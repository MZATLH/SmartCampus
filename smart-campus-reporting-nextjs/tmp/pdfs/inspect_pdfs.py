import sys
sys.path.insert(0, r"C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1201-1055-0_26.1201.1055.0_x64__3k8sg7r9htsxt\dependencies\python")
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
import pdfplumber
paths=[r"C:\Users\Muhammad  Zirly\Downloads\SMART CAMPUS REPORTING KELOMPOK 2 (1).pdf",r"C:\Users\Muhammad  Zirly\Downloads\Smart Campus Reporting – Revisi Dokumen (Konsep Duplikat ala Bug Bounty) & Pandu.pdf"]
terms=["daftar isi","uml","use case","activity diagram","sequence diagram","class diagram","erd","akun baru","registrasi","duplikat","fitur","aktor","kebutuhan fungsional","login"]
for path in paths:
    with pdfplumber.open(path) as pdf:
        print("\n###",path,"PAGES",len(pdf.pages))
        for i,page in enumerate(pdf.pages,1):
            text=(page.extract_text() or "").replace("\n"," | ")
            if any(t in text.lower() for t in terms):
                print(f"[{i}] {text[:1500]}")
