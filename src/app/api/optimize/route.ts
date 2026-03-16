import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { exec } from "child_process";
import fs from "fs/promises";
import path from "path";
import os from "os";

export const maxDuration = 60; // Max allowed for hobby plan

export async function POST(req: NextRequest) {
  try {
    const { baseResume, jobDescription, targetJobTitle, targetCompanyName, userApiKey } = await req.json();

    if (!baseResume || !jobDescription) {
      return NextResponse.json({ error: "Missing required fields: Base resume or job description." }, { status: 400 });
    }

    if (!userApiKey) {
      return NextResponse.json({ error: "A Gemini API Key is required to process the resume." }, { status: 401 });
    }

    const genAI = new GoogleGenerativeAI(userApiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `You are an expert resume writer and LaTeX engineer. Your task is to tailor the provided LaTeX resume to match the following Job Description.

Job Title: ${targetJobTitle || "Not provided"}
Company: ${targetCompanyName || "Not provided"}

Job Description:
${jobDescription}

Base Resume (LaTeX):
${baseResume}

Instructions:
1. Do NOT make major changes. Slightly tweak the existing experience bullet points and professional summary. Subtly add relevant keywords and skills from the Job Description into the existing text. The goal is to trick the ATS by inserting missing keywords organically, while preserving the original meaning and structure of the work history as much as possible. Keep the language professional, action-oriented, and truthful.
2. The output MUST be valid LaTeX code.
3. You MUST escape all special LaTeX characters (&, %, $, _, #, {, }) correctly in any new text to prevent compilation errors.
4. Keep the original document structure, preamble, formatting, and layout intact. Do NOT change layout or add new packages.
5. CRITICAL: The final resume MUST fit perfectly on ONE PAGE. Do not increase the overall length of the text. If you add a word, try to remove an unnecessary word so the total word count stays very close to the original.
6. Provide your response in exactly two parts separated by a distinct delimiter "===CHANGELOG_START===".
Part 1 (before the delimiter): The complete, ready-to-compile LaTeX code ONLY. Do not use markdown backticks.
Part 2 (after the delimiter): A very brief changelog/diff describing what you changed.

Output Format:
[Full LaTeX Code]
===CHANGELOG_START===
[Brief Changelog]
`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    const parts = responseText.split("===CHANGELOG_START===");
    let latexCode = parts[0].trim();
    
    // Attempt to strip out any markdown code wrappers if the AI hallucinated them
    if (latexCode.startsWith("```latex")) {
        latexCode = latexCode.substring("```latex".length).trim();
    } else if (latexCode.startsWith("```")) {
        latexCode = latexCode.substring(3).trim();
    }
    if (latexCode.endsWith("```")) {
        latexCode = latexCode.substring(0, latexCode.length - 3).trim();
    }
    
    const changelog = parts.length > 1 ? parts[1].trim() : "No specific changelog provided by AI.";

    // Securely compile PDF using a temporary directory
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "resume-"));
    const texFileName = "resume.tex";
    const texFilePath = path.join(tempDir, texFileName);
    
    await fs.writeFile(texFilePath, latexCode);

    try {
      // Run tectonic non-interactively
      await new Promise((resolve, reject) => {
        exec(`tectonic -o ${tempDir} ${texFilePath}`, (error, stdout, stderr) => {
          if (error) {
            reject({ error, stdout, stderr, latexCode });
          } else {
            resolve(stdout);
          }
        });
      });

      const pdfFilePath = path.join(tempDir, "resume.pdf");
      const pdfBuffer = await fs.readFile(pdfFilePath);
      const pdfBase64 = pdfBuffer.toString("base64");

      // Cleanup on success (fire and forget)
      fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});

      return NextResponse.json({
        success: true,
        latex: latexCode,
        pdfBase64,
        changelog
      });

    } catch (compilationError: any) {
      // Cleanup on failure
      const errorDetail = compilationError.stderr || compilationError.stdout || "Unknown LaTeX error";
      fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
      return NextResponse.json({
        success: false,
        error: "LaTeX compilation failed.",
        details: errorDetail.substring(Math.max(0, errorDetail.length - 2000)), // max 2000 chars of stdout which typically contains the error
        latex: latexCode,
        changelog
      }, { status: 500 }); // Status 500 triggers the frontend to show the "Download the .tex" fallback
    }

  } catch (error: any) {
    console.error("API Error:", error);
    return NextResponse.json({ error: error.message || "An unexpected error occurred." }, { status: 500 });
  }
}
