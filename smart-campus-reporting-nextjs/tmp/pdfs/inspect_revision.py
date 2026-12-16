import sys
sys.path.insert(0, r"C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1201-1055-0_26.1201.1055.0_x64__3k8sg7r9htsxt\dependencies\python")
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
import pdfplumber
path=r"C:\Users\Muhammad  Zirly\Downloads\Smart Campus Reporting – Revisi Dokumen (Konsep Duplikat ala Bug Bounty) & Pandu.pdf"
with pdfplumber.open(path) as pdf:
 print("PAGES",len(pdf.pages))
 for i,page in enumerate(pdf.pages,1):
  text=(page.extract_text() or "").replace("\n"," | ")
  print(f"[{i}] {len(text)} chars: {text[:2200]}")
