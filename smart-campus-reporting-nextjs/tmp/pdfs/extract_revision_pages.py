import sys
sys.path.insert(0, r"C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1201-1055-0_26.1201.1055.0_x64__3k8sg7r9htsxt\dependencies\python")
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
import pdfplumber
p=r"C:\Users\Muhammad  Zirly\Downloads\Smart Campus Reporting – Revisi Dokumen (Konsep Duplikat ala Bug Bounty) & Pandu.pdf"
with pdfplumber.open(p) as pdf:
 for n in range(8,31):
  text=(pdf.pages[n-1].extract_text() or "")
  print(f"\n===== PAGE {n} =====\n{text[:2100]}")
