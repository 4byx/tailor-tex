import { NextRequest, NextResponse } from "next/server";
import { exec } from "child_process";
import fs from "fs/promises";
import path from "path";
import os from "os";

export async function POST(req: NextRequest) {
  try {
    const { latexCode } = await req.json();

    if (!latexCode) {
      return NextResponse.json({ error: "LaTeX code is required" }, { status: 400 });
    }

    // Create a temporary directory for compilation
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "resume-compile-"));
    const texFilePath = path.join(tempDir, "resume.tex");
    
    // Save the code to a .tex file
    await fs.writeFile(texFilePath, latexCode, "utf8");

    // Run pdflatex command in the temp directory
    return new Promise<NextResponse>((resolve) => {
      // run tectonic
      exec(
        `tectonic resume.tex`,
        { cwd: tempDir, timeout: 30000 },
        async (error, stdout, stderr) => {
          let pdfBuffer: Buffer | null = null;
          let pdfExists = false;
          
          const pdfPath = path.join(tempDir, "resume.pdf");
          
          try {
            // Check if PDF actually compiled despite error
            await fs.access(pdfPath);
            pdfExists = true;
            pdfBuffer = await fs.readFile(pdfPath);
          } catch (e) {
            pdfExists = false;
          }

          // Cleanup temp files
          try {
            await fs.rm(tempDir, { recursive: true, force: true });
          } catch (cleanupError) {
            console.error("Failed to clean up temporary directory:", cleanupError);
          }

          if (error && !pdfExists) {
            console.error("pdflatex compilation failed:", stdout, stderr);
            resolve(
              NextResponse.json(
                { error: "We hit a snag compiling the PDF.", details: stdout || stderr || error.message },
                { status: 500 }
              )
            );
            return;
          }

          if (pdfExists && pdfBuffer) {
            // Send back the PDF buffer
            resolve(
              new NextResponse(pdfBuffer as any, {
                status: 200,
                headers: {
                  "Content-Type": "application/pdf",
                  "Content-Disposition": `attachment; filename="Tailored_Resume.pdf"`,
                },
              })
            );
          } else {
            resolve(
              NextResponse.json(
                { error: "Expected PDF was not found after compilation attempt." },
                { status: 500 }
              )
            );
          }
        }
      );
    });
  } catch (error: any) {
    console.error("Compilation error route wrapper:", error);
    return NextResponse.json(
      { error: "Internal compilation server error." },
      { status: 500 }
    );
  }
}
