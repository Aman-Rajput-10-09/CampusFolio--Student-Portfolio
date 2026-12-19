"""Seed rich, realistic Information Technology faculty, 26 diverse students,
campus feed posts, and active notices for testing pagination, search, RAG,
avatars, and newsletter date-scope filtering.

Preserves existing accounts (e.g. System Admin and Aman Anand UE238009).
"""
import asyncio
from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.core.security import hash_password
from app.db.session import AsyncSessionLocal, engine
from app.models.notice import Notice
from app.models.profile import Achievement, FacultyProfile, Project, StudentProfile
from app.models.user import AccountStatus, User, UserRole
from app.services.rag_service import reindex_student_documents

DEPT = "Information Technology"
DEMO_PASS = "DemoPass123!"


def _dt(year: int, month: int, day: int, hour: int = 10) -> datetime:
    return datetime(year, month, day, hour, 0, tzinfo=timezone.utc)


FACULTY_DATA = [
    ("dr.amandeep.verma@uiet.edu", "Prof. Dr. Amandeep Verma", "FAC-IT-101", "Professor & HOD", "Distributed Computing, Cloud Security & IoT Systems"),
    ("dr.krishan.kumar@uiet.edu", "Prof. Dr. Krishan Kumar", "FAC-IT-102", "Professor", "Machine Learning, Data Mining & Evolutionary Algorithms"),
    ("dr.roopali.garg@uiet.edu", "Prof. Dr. Roopali Garg", "FAC-IT-103", "Professor", "Wireless Sensor Networks, Optical Networks & Edge AI"),
    ("dr.veenu.mangat@uiet.edu", "Prof. Dr. Veenu Mangat", "FAC-IT-104", "Professor", "Recommender Systems, Deep Learning & NLP"),
    ("dr.mandeep.kaur@uiet.edu", "Prof. Dr. Mandeep Kaur", "FAC-IT-105", "Associate Professor", "Computer Vision, Medical Imaging & Bioengineering AI"),
    ("dr.raj.kumari@uiet.edu", "Prof. Dr. Raj Kumari", "FAC-IT-106", "Associate Professor", "Software Engineering, Database Systems & Big Data"),
    ("dr.neelam.goel@uiet.edu", "Dr. Neelam Goel", "FAC-IT-107", "Assistant Professor", "Bioinformatics, Cryptography & Information Security"),
    ("dr.vikas.bali@uiet.edu", "Dr. Vikas Bali", "FAC-IT-108", "Assistant Professor", "Embedded Systems, Robotics & Autonomous Control"),
]

# 26 diverse students covering every archetype, programme, year, CGPA band,
# and spanning 2024-25, 2025-26, and current 2026-27 academic year dates.
STUDENTS_DATA = [
    {
        "email": "pankhuri.bhatia@uiet.edu", "name": "Pankhuri Bhatia", "roll": "UE238068",
        "programme": "B.E.", "year": 4, "cgpa": 9.64,
        "headline": "Medical AI & Deep Learning Researcher",
        "bio": "Undergraduate researcher building reproducible 3D medical segmentation and cranial reconstruction pipelines.",
        "skills": ["Python", "PyTorch", "OpenCV", "MONAI", "FastAPI", "Docker"],
        "github": "https://github.com/pankhuri-it", "linkedin": "https://linkedin.com/in/pankhuri-bhatia",
        "website": "https://pankhuri.dev",
        "projects": [
            ("CRIGNet 3D Cranial Reconstruction", "End-to-end CT preprocessing, segmentation, and 3D implant generation cutting turnaround from 45 min to 30 sec.", ["Python", "PyTorch", "FastAPI", "Docker"], "https://github.com/pankhuri-it/crignet", "https://crignet.demo.app", _dt(2026, 9, 12), True),
        ],
        "achievements": [
            ("Published in Bioengineering (MDPI)", "research", "MDPI", "Co-authored AI framework for cranial defect diagnosis and implant generation.", "2026-08", _dt(2026, 8, 22), True),
            ("Best Paper Presentation — IEEE INDICON", "award", "IEEE", "Awarded best student paper in Healthcare AI track.", "2025-12", _dt(2025, 12, 14), False),
        ],
    },
    {
        "email": "daksh.goyal@uiet.edu", "name": "Daksh Goyal", "roll": "UE228029",
        "programme": "B.E.", "year": 4, "cgpa": 9.52,
        "headline": "Systems Engineer & Competitive Programmer",
        "bio": "Focused on storage engines, compilers, and high-throughput distributed backends in C++ and Go.",
        "skills": ["C++", "Go", "Rust", "Linux", "PostgreSQL", "Algorithms"],
        "github": "https://github.com/daksh-sys", "linkedin": "https://linkedin.com/in/daksh-goyal",
        "website": None,
        "projects": [
            ("MiniLSM Crash-Safe KV Engine", "Log-Structured Merge tree storage engine in C++ with WAL recovery, Bloom filters, and leveled compaction.", ["C++", "CMake", "Linux"], "https://github.com/daksh-sys/minilsm", None, _dt(2026, 10, 4), True),
        ],
        "achievements": [
            ("GATE CSIT All India Rank 49", "award", "IISc Bengaluru / MoE", "Secured AIR 49 among 120,000+ candidates in CS & IT.", "2026-03", _dt(2026, 3, 20), True),
            ("ICPC Regionalist — Amritapuri", "hackathon", "ICPC", "Qualified and finished Top 25 in the Asia West Regional.", "2025-11", _dt(2025, 11, 18), False),
        ],
    },
    {
        "email": "nisha.malhotra@uiet.edu", "name": "Nisha Malhotra", "roll": "UE238054",
        "programme": "B.E.", "year": 4, "cgpa": 9.38,
        "headline": "NLP & Multilingual RAG Systems Builder",
        "bio": "Designing low-latency retrieval-augmented generation assistants for Indian regional languages.",
        "skills": ["Python", "PyTorch", "RAG", "LangChain", "FastAPI", "pgvector"],
        "github": "https://github.com/nisha-nlp", "linkedin": "https://linkedin.com/in/nisha-malhotra",
        "website": "https://nishamalhotra.ai",
        "projects": [
            ("BhashaTutor Multilingual RAG", "Citations-grounded tutoring assistant indexing university lecture PDFs across Hindi, Punjabi, and English.", ["Python", "FastAPI", "pgvector", "React"], "https://github.com/nisha-nlp/bhashatutor", "https://bhashatutor.app", _dt(2026, 10, 18), True),
        ],
        "achievements": [
            ("Smart India Hackathon 2026 Winner", "hackathon", "MoE Innovation Cell", "National winner in EdTech AI problem statement.", "2026-11", _dt(2026, 11, 20), True),
            ("ML Research Intern — Adobe India", "internship", "Adobe", "Worked on document chunking and hybrid retrieval evaluation pipelines.", "2026-07", _dt(2026, 7, 30), True),
        ],
    },
    {
        "email": "aanya.kapoor@uiet.edu", "name": "Aanya Kapoor", "roll": "UE228011",
        "programme": "B.E.", "year": 4, "cgpa": 9.18,
        "headline": "Student Founder & Full-Stack Engineer",
        "bio": "Building campus SaaS tools and analytics products. Passionate about developer experience and product design.",
        "skills": ["TypeScript", "React", "Next.js", "FastAPI", "PostgreSQL", "Tailwind CSS"],
        "github": "https://github.com/aanya-builds", "linkedin": "https://linkedin.com/in/aanya-kapoor",
        "website": "https://vizibble.in",
        "projects": [
            ("Vizibble Campus Placement Studio", "Student-founded analytics SaaS converting placement spreadsheets into live recruiter dashboards.", ["Next.js", "FastAPI", "PostgreSQL", "Recharts"], "https://github.com/aanya-builds/vizibble", "https://vizibble.in", _dt(2026, 8, 15), True),
        ],
        "achievements": [
            ("Startup Incubation Grant — UIET IIC", "startup", "Institution's Innovation Council", "Awarded ₹2.5L seed grant for Vizibble campus analytics venture.", "2026-09", _dt(2026, 9, 10), True),
            ("Software Freedom Day Lead Organizer", "club", "UIET Open Source Club", "Led 300+ attendees across Linux and open-source workshops.", "2025-09", _dt(2025, 9, 21), False),
        ],
    },
    {
        "email": "simran.kaur@uiet.edu", "name": "Simran Kaur", "roll": "UE248039",
        "programme": "B.E.", "year": 3, "cgpa": 9.35,
        "headline": "Frontend Architect & Data Visualization Designer",
        "bio": "Obsessed with crisp typography, accessible interfaces, and interactive storytelling with data.",
        "skills": ["React", "TypeScript", "Tailwind CSS", "Figma", "D3.js", "Next.js"],
        "github": "https://github.com/simran-ui", "linkedin": "https://linkedin.com/in/simran-kaur",
        "website": "https://simrankaur.design",
        "projects": [
            ("Placement Pulse Visualizer", "Interactive React dashboard exploring package distributions, hiring trends, and branch comparisons.", ["React", "TypeScript", "Recharts", "Tailwind CSS"], "https://github.com/simran-ui/placement-pulse", "https://pulse.uiet.dev", _dt(2026, 9, 25), True),
        ],
        "achievements": [
            ("Best UI/UX Award — GOONJ Techfest", "award", "UIET Technical Council", "1st place among 64 teams for design craft and accessibility.", "2026-10", _dt(2026, 10, 14), True),
        ],
    },
    {
        "email": "rohit.verma@uiet.edu", "name": "Rohit Verma", "roll": "UE238077",
        "programme": "B.E.", "year": 4, "cgpa": 8.61,
        "headline": "Cybersecurity & Network Defense Analyst",
        "bio": "CTF competitor focused on web application security, threat detection, and zero-trust infrastructure.",
        "skills": ["Python", "Linux", "Wireshark", "Burp Suite", "Docker", "OAuth2"],
        "github": "https://github.com/rohit-sec", "linkedin": "https://linkedin.com/in/rohit-verma",
        "website": None,
        "projects": [
            ("NetSentinel Lab Intrusion Detector", "Real-time anomaly detector flagging port scans and credential stuffing across campus lab subnets.", ["Python", "Zeek", "Docker", "React"], "https://github.com/rohit-sec/netsentinel", None, _dt(2026, 11, 2), True),
        ],
        "achievements": [
            ("National Cyber Suraksha CTF — Rank 4", "hackathon", "CERT-In", "Finished 4th nationwide in forensics and binary exploitation challenges.", "2026-09", _dt(2026, 9, 28), True),
            ("Security Engineering Intern — Razorpay", "internship", "Razorpay", "Automated API auth fuzzing and OAuth misconfiguration checks.", "2026-06", _dt(2026, 6, 20), False),
        ],
    },
    {
        "email": "shrey.singh@uiet.edu", "name": "Shreyvardhan Singh", "roll": "UE238098",
        "programme": "B.E.", "year": 4, "cgpa": 8.94,
        "headline": "Robotics Systems & Autonomous Control Developer",
        "bio": "Building ROS2 perception stacks, PID-tuned mobile robots, and embedded sensor fusion firmware.",
        "skills": ["C++", "Python", "ROS2", "Arduino", "OpenCV", "Embedded Systems"],
        "github": "https://github.com/shrey-bot", "linkedin": "https://linkedin.com/in/shrey-singh",
        "website": None,
        "projects": [
            ("AutoMaze ROS2 Navigation Bot", "Autonomous LiDAR and camera-fusion robot with dynamic curve prediction and SLAM.", ["C++", "ROS2", "OpenCV", "Python"], "https://github.com/shrey-bot/automaze", None, _dt(2026, 8, 29), True),
        ],
        "achievements": [
            ("1st Place RoboRace — TechKritik", "hackathon", "CCET Chandigarh", "Won RoboRace and placed runner-up in RoboSoccer.", "2026-10", _dt(2026, 10, 8), True),
        ],
    },
    {
        "email": "aarav.sharma@uiet.edu", "name": "Aarav Sharma", "roll": "UE228005",
        "programme": "B.E.", "year": 4, "cgpa": 8.88,
        "headline": "Cloud Native & DevOps Engineer",
        "bio": "Designing scalable Kubernetes workloads, Terraform IaC templates, and observability pipelines.",
        "skills": ["Docker", "Kubernetes", "Terraform", "AWS", "Go", "Python"],
        "github": "https://github.com/aarav-cloud", "linkedin": "https://linkedin.com/in/aarav-sharma",
        "website": None,
        "projects": [
            ("AutoScale Campus Code Judge", "Sandboxed Kubernetes execution engine supporting 1,200 concurrent competitive programming submissions.", ["Go", "Kubernetes", "Docker", "Redis"], "https://github.com/aarav-cloud/autoscale-judge", None, _dt(2026, 11, 10), True),
        ],
        "achievements": [
            ("Certified Kubernetes Application Developer", "certification", "CNCF", "Scored 94% on hands-on cluster administration exam.", "2026-07", _dt(2026, 7, 15), True),
        ],
    },
    {
        "email": "tanya.chawla@uiet.edu", "name": "Tanya Chawla", "roll": "UE228091",
        "programme": "B.E.", "year": 4, "cgpa": 9.07,
        "headline": "Data Engineer & Analytics Pipeline Builder",
        "bio": "Transforming messy real-time event streams into clean warehouse models with Spark and Airflow.",
        "skills": ["Python", "SQL", "Airflow", "Spark", "PostgreSQL", "Docker"],
        "github": "https://github.com/tanya-data", "linkedin": "https://linkedin.com/in/tanya-chawla",
        "website": None,
        "projects": [
            ("StreamPulse Campus Telemetry", "Kafka-to-PostgreSQL streaming pipeline measuring library and lab utilization in real time.", ["Python", "Kafka", "Airflow", "PostgreSQL"], "https://github.com/tanya-data/streampulse", None, _dt(2026, 9, 5), True),
        ],
        "achievements": [
            ("Dean's List for Academic Excellence", "award", "Department of IT", "Top 5% academic standing across six consecutive semesters.", "2026-08", _dt(2026, 8, 10), True),
        ],
    },
    {
        "email": "ria.deshmukh@uiet.edu", "name": "Ria Deshmukh", "roll": "UE248063",
        "programme": "B.E.", "year": 3, "cgpa": 9.15,
        "headline": "IoT Software & Smart Campus Developer",
        "bio": "Connecting ESP32 sensor meshes with modern FastAPI backends for sustainable campus automation.",
        "skills": ["Python", "C++", "ESP32", "MQTT", "FastAPI", "React"],
        "github": "https://github.com/ria-iot", "linkedin": "https://linkedin.com/in/ria-deshmukh",
        "website": None,
        "projects": [
            ("EcoLab Smart Energy Monitor", "MQTT telemetry and alerting platform that reduced idle lab AC consumption by 19%.", ["ESP32", "MQTT", "FastAPI", "React"], "https://github.com/ria-iot/ecolab", None, _dt(2026, 10, 22), True),
        ],
        "achievements": [
            ("1st Runner-Up — GreenTech Ideathon", "hackathon", "University Innovation Council", "Recognized for measurable campus energy savings prototype.", "2026-09", _dt(2026, 9, 18), False),
        ],
    },
    {
        "email": "kunal.bansal@uiet.edu", "name": "Kunal Bansal", "roll": "UE248024",
        "programme": "B.E.", "year": 3, "cgpa": 8.74,
        "headline": "Mobile & Cross-Platform App Developer",
        "bio": "Crafting smooth Flutter and React Native apps used daily by hundreds of campus students.",
        "skills": ["Flutter", "Dart", "React Native", "Firebase", "TypeScript", "SQL"],
        "github": "https://github.com/kunal-mobile", "linkedin": "https://linkedin.com/in/kunal-bansal",
        "website": None,
        "projects": [
            ("CampusConnect Companion App", "All-in-one timetable, noticeboard, and hackathon registration app for IT students.", ["Flutter", "Dart", "Firebase"], "https://github.com/kunal-mobile/campusconnect", "https://campusconnect.app", _dt(2026, 11, 14), True),
        ],
        "achievements": [
            ("GDG Flutter Build Sprint Winner", "hackathon", "Google Developer Groups", "Best offline-first mobile experience at Chandigarh sprint.", "2026-10", _dt(2026, 10, 26), True),
        ],
    },
    {
        "email": "manav.gill@uiet.edu", "name": "Manav Gill", "roll": "UE238045",
        "programme": "B.E.", "year": 4, "cgpa": 8.53,
        "headline": "Distributed Backend & Open Source Contributor",
        "bio": "Python/FastAPI engineer passionate about testing, async concurrency, and developer tooling.",
        "skills": ["Python", "FastAPI", "PostgreSQL", "Redis", "Docker", "Pytest"],
        "github": "https://github.com/manav-oss", "linkedin": "https://linkedin.com/in/manav-gill",
        "website": None,
        "projects": [
            ("QuickExam Async Quiz Engine", "High-concurrency quiz platform handling 2,500 simultaneous submissions with sub-80ms p95.", ["Python", "FastAPI", "Redis", "PostgreSQL"], "https://github.com/manav-oss/quickexam", None, _dt(2026, 8, 19), True),
        ],
        "achievements": [
            ("Google Summer of Code 2026 Contributor", "open_source", "Google Open Source", "Contributed async webhook retry and observability features.", "2026-08", _dt(2026, 8, 25), True),
        ],
    },
    {
        "email": "meera.iyer@uiet.edu", "name": "Meera Iyer", "roll": "UE238059",
        "programme": "B.E.", "year": 4, "cgpa": 9.22,
        "headline": "Applied AI & Healthcare Informatics",
        "bio": "Bridging clinical datasets and explainable machine learning models for rural screening.",
        "skills": ["Python", "Scikit-learn", "PyTorch", "Pandas", "SQL", "FastAPI"],
        "github": "https://github.com/meera-ai", "linkedin": "https://linkedin.com/in/meera-iyer",
        "website": None,
        "projects": [
            ("RetinaCare Screening API", "Diabetic retinopathy triage model with Grad-CAM heatmaps served via FastAPI.", ["Python", "PyTorch", "FastAPI"], "https://github.com/meera-ai/retinacare", None, _dt(2025, 4, 12), False),
        ],
        "achievements": [
            ("Women in Engineering Scholarship", "fellowship", "IEEE WIE", "Merit scholarship recognizing research in assistive healthcare AI.", "2026-09", _dt(2026, 9, 3), True),
        ],
    },
    {
        "email": "kabir.nair@uiet.edu", "name": "Kabir Nair", "roll": "UE258017",
        "programme": "B.E.", "year": 2, "cgpa": 8.42,
        "headline": "Web Developer & Open Source Enthusiast",
        "bio": "Second-year IT student exploring TypeScript, Node.js, and collaborative web applications.",
        "skills": ["JavaScript", "TypeScript", "React", "Node.js", "MongoDB", "Git"],
        "github": "https://github.com/kabir-web", "linkedin": "https://linkedin.com/in/kabir-nair",
        "website": None,
        "projects": [
            ("StudyDeck Flashcard Sync", "Spaced-repetition study deck app with offline storage and group sharing.", ["React", "TypeScript", "Node.js"], "https://github.com/kabir-web/studydeck", "https://studydeck.dev", _dt(2026, 11, 1), True),
        ],
        "achievements": [
            ("Hacktoberfest Maintainer Badge", "open_source", "DigitalOcean", "Reviewed 40+ beginner pull requests for campus open-source repos.", "2026-10", _dt(2026, 10, 31), False),
        ],
    },
    {
        "email": "ishita.bose@uiet.edu", "name": "Ishita Bose", "roll": "UE248031",
        "programme": "B.E.", "year": 3, "cgpa": 8.95,
        "headline": "Computer Vision & AR/VR Explorer",
        "bio": "Creating interactive spatial computing demos and real-time pose tracking applications.",
        "skills": ["Python", "OpenCV", "Unity", "C#", "TensorFlow", "WebXR"],
        "github": "https://github.com/ishita-xr", "linkedin": "https://linkedin.com/in/ishita-bose",
        "website": None,
        "projects": [
            ("SignSpeak Real-Time Translator", "Webcam-based sign language to speech web tool running inference client-side.", ["Python", "TensorFlow", "React", "WebRTC"], "https://github.com/ishita-xr/signspeak", None, _dt(2026, 9, 20), True),
        ],
        "achievements": [
            ("Best Accessibility Hack — HackUIET", "hackathon", "UIET Coding Society", "Won top accessibility prize for live sign translation demo.", "2026-08", _dt(2026, 8, 17), True),
        ],
    },
    {
        "email": "arjun.mehta@uiet.edu", "name": "Arjun Mehta", "roll": "UE258008",
        "programme": "B.E.", "year": 2, "cgpa": 7.92,
        "headline": "Backend Learner & Database Enthusiast",
        "bio": "Building clean REST APIs and learning SQL query optimization and containerization.",
        "skills": ["Python", "SQL", "FastAPI", "Docker", "Linux", "Git"],
        "github": "https://github.com/arjun-dev", "linkedin": "https://linkedin.com/in/arjun-mehta",
        "website": None,
        "projects": [
            ("LibTrack Book Inventory API", "Library checkout and overdue reminder API with JWT auth and PostgreSQL.", ["Python", "FastAPI", "PostgreSQL"], "https://github.com/arjun-dev/libtrack", None, _dt(2026, 10, 11), False),
        ],
        "achievements": [
            ("SQL Gold Badge — HackerRank", "certification", "HackerRank", "Completed advanced joins, window functions, and indexing track.", "2026-07", _dt(2026, 7, 22), False),
        ],
    },
    {
        "email": "divya.reddy@uiet.edu", "name": "Divya Reddy", "roll": "UE238023",
        "programme": "B.E.", "year": 4, "cgpa": 9.41,
        "headline": "Blockchain & Applied Cryptography Researcher",
        "bio": "Working on verifiable academic credentials and privacy-preserving zero-knowledge proofs.",
        "skills": ["Solidity", "Rust", "TypeScript", "Cryptography", "PostgreSQL", "Node.js"],
        "github": "https://github.com/divya-zk", "linkedin": "https://linkedin.com/in/divya-reddy",
        "website": None,
        "projects": [
            ("CertiChain Degree Verifier", "Tamper-evident credential issuance and instant QR verification for universities.", ["Solidity", "TypeScript", "React", "Node.js"], "https://github.com/divya-zk/certichain", "https://certichain.demo", _dt(2026, 9, 14), True),
        ],
        "achievements": [
            ("Patent Filed: Verifiable Transcript Protocol", "patent", "Indian Patent Office", "Provisional patent filed for privacy-preserving transcript proofs.", "2026-08", _dt(2026, 8, 28), True),
        ],
    },
    {
        "email": "vikram.joshi@uiet.edu", "name": "Vikram Joshi", "roll": "UE228099",
        "programme": "B.E.", "year": 4, "cgpa": 7.65,
        "headline": "Sports Captain & Full-Stack Developer",
        "bio": "Balancing software engineering projects with leading the university football squad.",
        "skills": ["Java", "Spring Boot", "React", "MySQL", "Docker", "Git"],
        "github": "https://github.com/vikram-it", "linkedin": "https://linkedin.com/in/vikram-joshi",
        "website": None,
        "projects": [
            ("MatchDay Tournament Scheduler", "Fixture generation and live scoreboard web app for inter-college sports fests.", ["React", "Spring Boot", "MySQL"], "https://github.com/vikram-it/matchday", None, _dt(2026, 10, 29), False),
        ],
        "achievements": [
            ("North Zone Inter-University Football Gold", "sports", "AIU", "Captained university team to regional championship victory.", "2026-10", _dt(2026, 10, 5), True),
        ],
    },
    {
        "email": "zoya.khan@uiet.edu", "name": "Zoya Khan", "roll": "UE268041",
        "programme": "B.E.", "year": 1, "cgpa": None,
        "headline": "First-Year IT Student & Design Enthusiast",
        "bio": "Just started my B.E. journey—learning C, Python, and visual design fundamentals.",
        "skills": ["Python", "C", "HTML", "CSS", "Figma"],
        "github": "https://github.com/zoya-uiet", "linkedin": None,
        "website": None,
        "projects": [
            ("Campus Map Starter Guide", "Interactive HTML/CSS guide helping freshers locate labs, canteens, and hostels.", ["HTML", "CSS", "JavaScript"], "https://github.com/zoya-uiet/campus-map", None, _dt(2026, 11, 18), True),
        ],
        "achievements": [
            ("Best Freshers Design Poster", "arts", "UIET Cultural Club", "1st place in orientation week digital poster contest.", "2026-09", _dt(2026, 9, 12), False),
        ],
    },
    {
        "email": "rohan.patel@uiet.edu", "name": "Rohan Patel", "roll": "UE248071",
        "programme": "B.E.", "year": 3, "cgpa": 8.12,
        "headline": "Game Developer & Graphics Programmer",
        "bio": "Building stylized indie games, WebGL shaders, and procedural terrain tools.",
        "skills": ["C++", "C#", "Unity", "OpenGL", "Blender", "Python"],
        "github": "https://github.com/rohan-gfx", "linkedin": "https://linkedin.com/in/rohan-patel",
        "website": None,
        "projects": [
            ("VoxelHills Terrain Sandbox", "Procedural chunk-based terrain renderer with custom GLSL water shaders.", ["C++", "OpenGL", "GLSL"], "https://github.com/rohan-gfx/voxelhills", None, _dt(2025, 2, 14), False),
        ],
        "achievements": [
            ("Global Game Jam Chandigarh Finalist", "hackathon", "IGDA", "Shipped a cooperative puzzle game in 48 hours.", "2026-01", _dt(2026, 1, 28), False),
        ],
    },
    {
        "email": "sneha.kulkarni@uiet.edu", "name": "Sneha Kulkarni", "roll": "UE238083",
        "programme": "B.E.", "year": 4, "cgpa": 8.79,
        "headline": "Cloud Security & NSS Volunteer Lead",
        "bio": "Passionate about inclusive tech education, cybersecurity hygiene, and community outreach.",
        "skills": ["Python", "AWS", "Linux", "Terraform", "SIEM", "Bash"],
        "github": "https://github.com/sneha-sec", "linkedin": "https://linkedin.com/in/sneha-kulkarni",
        "website": None,
        "projects": [
            ("PhishGuard Awareness Simulator", "Safe internal phishing drill and dashboard built for campus computer labs.", ["Python", "FastAPI", "React"], "https://github.com/sneha-sec/phishguard", None, _dt(2026, 8, 5), False),
        ],
        "achievements": [
            ("NSS Best Volunteer Award 2026", "community", "NSS Panjab University", "Led digital literacy camps for 200+ local school students.", "2026-09", _dt(2026, 9, 24), True),
        ],
    },
    {
        "email": "pranjal.verma@uiet.edu", "name": "Pranjal Verma", "roll": "MT258004",
        "programme": "M.Tech", "year": 2, "cgpa": 9.48,
        "headline": "M.Tech Scholar in Federated Learning",
        "bio": "Postgraduate researcher studying differential privacy and communication-efficient edge training.",
        "skills": ["Python", "PyTorch", "Flower", "Docker", "LaTeX", "Statistics"],
        "github": "https://github.com/pranjal-fl", "linkedin": "https://linkedin.com/in/pranjal-verma",
        "website": None,
        "projects": [
            ("FedEdge Privacy Benchmark", "Reproducible benchmark comparing FedAvg, FedProx, and DP-SGD on IoT nodes.", ["Python", "PyTorch", "Flower"], "https://github.com/pranjal-fl/fededge", None, _dt(2026, 10, 1), True),
        ],
        "achievements": [
            ("Master's Thesis Mid-Term Distinction", "masters", "Department of IT", "Awarded highest grade for federated IoT intrusion detection thesis.", "2026-11", _dt(2026, 11, 8), True),
        ],
    },
    {
        "email": "anika.sethi@uiet.edu", "name": "Anika Sethi", "roll": "PHD23IT02",
        "programme": "PhD", "year": 4, "cgpa": None,
        "headline": "Doctoral Researcher in Explainable AI",
        "bio": "PhD candidate investigating causal attribution methods for clinical decision support systems.",
        "skills": ["Python", "PyTorch", "CausalML", "R", "LaTeX", "Biostatistics"],
        "github": "https://github.com/anika-xai", "linkedin": "https://linkedin.com/in/anika-sethi",
        "website": None,
        "projects": [
            ("CausalMed Attribution Toolkit", "Open-source library generating counterfactual explanations for tabular medical models.", ["Python", "PyTorch", "Scikit-learn"], "https://github.com/anika-xai/causalmed", None, _dt(2026, 9, 8), True),
        ],
        "achievements": [
            ("PhD Pre-Submission Colloquium Cleared", "doctoral", "Panjab University", "Successfully defended doctoral dissertation findings before expert panel.", "2026-10", _dt(2026, 10, 19), True),
            ("Journal Publication — Computers in Biology", "research", "Elsevier", "Published survey on causal explainability in healthcare.", "2024-11", _dt(2024, 11, 15), False),
        ],
    },
    {
        "email": "yash.malik@uiet.edu", "name": "Yash Malik", "roll": "UE258052",
        "programme": "B.E.", "year": 2, "cgpa": 6.95,
        "headline": "Web Dev & Music Club Coordinator",
        "bio": "Building creative audio web experiments while organizing campus cultural nights.",
        "skills": ["JavaScript", "HTML", "CSS", "React", "Web Audio API"],
        "github": "https://github.com/yash-audio", "linkedin": None,
        "website": None,
        "projects": [
            ("BeatLoop Browser Synth", "Zero-install drum machine and sequencer powered by Web Audio API.", ["JavaScript", "React", "Web Audio API"], "https://github.com/yash-audio/beatloop", "https://beatloop.fun", _dt(2026, 11, 15), True),
        ],
        "achievements": [
            ("GOONJ Cultural Stage Coordinator", "arts", "UIET Cultural Council", "Managed sound, lighting, and schedules for 14 college bands.", "2026-10", _dt(2026, 10, 15), False),
        ],
    },
    {
        "email": "aditi.joshi@uiet.edu", "name": "Aditi Joshi", "roll": "UE248003",
        "programme": "B.E.", "year": 3, "cgpa": 8.66,
        "headline": "Product Analyst & Technical Writer",
        "bio": "Turning complex engineering systems into clear user docs, workshops, and product metrics.",
        "skills": ["SQL", "Python", "Tableau", "Markdown", "Figma", "Notion"],
        "github": "https://github.com/aditi-docs", "linkedin": "https://linkedin.com/in/aditi-joshi",
        "website": None,
        "projects": [
            ("Freshers Git & Linux Handbook", "Illustrated open-source starter guide adopted by first-year IT lab sections.", ["Markdown", "VitePress", "Git"], "https://github.com/aditi-docs/git-handbook", "https://git-handbook.uiet.dev", _dt(2026, 8, 26), True),
        ],
        "achievements": [
            ("API Documentation Workshop Lead", "workshop", "UIET Coding Society", "Conducted hands-on OpenAPI and Postman workshop for 110 students.", "2026-09", _dt(2026, 9, 15), False),
        ],
    },
    {
        "email": "harsh.rana@uiet.edu", "name": "Harsh Rana", "roll": "UE238036",
        "programme": "B.E.", "year": 4, "cgpa": 8.31,
        "headline": "Software Development Intern & Cloud Builder",
        "bio": "Focused on reliable microservices, CI/CD pipelines, and practical full-stack apps.",
        "skills": ["TypeScript", "Node.js", "Docker", "AWS", "PostgreSQL", "GraphQL"],
        "github": "https://github.com/harsh-rana", "linkedin": "https://linkedin.com/in/harsh-rana",
        "website": None,
        "projects": [
            ("QueueFlow Webhook Dispatcher", "Retry-safe asynchronous webhook delivery microservice with dead-letter queues.", ["TypeScript", "Node.js", "Redis", "PostgreSQL"], "https://github.com/harsh-rana/queueflow", None, _dt(2025, 3, 20), False),
        ],
        "achievements": [
            ("Backend Engineering Intern — Zomato", "internship", "Zomato", "Reduced checkout retry latency by 22% across staging clusters.", "2026-07", _dt(2026, 7, 28), True),
        ],
    },
]

NOTICES_DATA = [
    ("Annual IT Newsletter 2026–27 Submissions Open", "Students and faculty are invited to submit projects, internships, publications, and event highlights through the Contributions tab before 15 January 2027.", 45),
    ("Smart India Hackathon Internal Screening", "Shortlisted teams must submit their architecture slide deck and live demo repository link by Friday, 5:00 PM.", 18),
    ("Mid-Semester Project Evaluation Schedule", "B.E. 4th-year capstone reviews will be conducted in IT Labs 1–4 next week. Check your mentor slot on the noticeboard.", 12),
    ("Cloud & Kubernetes Hands-On Bootcamp", "A two-day weekend workshop covering Docker, Kubernetes deployments, and CI/CD pipelines. Open to all IT students.", 21),
    ("Research Paper Reading Group — RAG & Agents", "Weekly Friday seminar at 3:30 PM in Room 214 discussing retrieval evaluation and multimodal agents.", 30),
    ("Placement Drive: Summer Internship Registrations", "3rd-year students interested in upcoming product engineering internships should update their GitHub, LinkedIn, and Website links.", 14),
    ("Open Source Sprint — Winter Contributions", "Join the UIET Open Source Club for guided PR reviews and issue triage across campus repositories.", 25),
    ("Lab Maintenance Window This Saturday", "IT Lab 3 servers will undergo security patching from 10:00 AM to 2:00 PM. Please save local work beforehand.", 7),
]


async def seed() -> None:
    pw_hash = hash_password(DEMO_PASS)
    created_faculty = 0
    created_students = 0
    created_notices = 0
    to_reindex: list[str] = []

    async with AsyncSessionLocal() as db:
        # 1. Seed Faculty
        hod_user = None
        for email, full_name, emp_id, designation, spec in FACULTY_DATA:
            existing = (await db.execute(select(User).where(User.email == email))).scalar_one_or_none()
            if existing:
                if hod_user is None:
                    hod_user = existing
                continue
            user = User(
                email=email,
                full_name=full_name,
                password_hash=pw_hash,
                role=UserRole.FACULTY,
                status=AccountStatus.ACTIVE,
            )
            db.add(user)
            await db.flush()
            db.add(
                FacultyProfile(
                    user_id=user.id,
                    employee_id=emp_id,
                    department=DEPT,
                    designation=designation,
                    specialization=spec,
                )
            )
            created_faculty += 1
            if hod_user is None:
                hod_user = user

        # 2. Seed 26 Students
        for row in STUDENTS_DATA:
            existing = (await db.execute(select(User).where(User.email == row["email"]))).scalar_one_or_none()
            if existing:
                continue
            user = User(
                email=row["email"],
                full_name=row["name"],
                password_hash=pw_hash,
                role=UserRole.STUDENT,
                status=AccountStatus.ACTIVE,
            )
            db.add(user)
            await db.flush()
            profile = StudentProfile(
                user_id=user.id,
                roll_number=row["roll"],
                department=DEPT,
                programme=row["programme"],
                year_of_study=row["year"],
                cgpa=row["cgpa"],
                headline=row["headline"],
                bio=row["bio"],
                skills=row["skills"],
                github_url=row["github"],
                linkedin_url=row["linkedin"],
                portfolio_url=row["website"],
                resume_summary=row["bio"],
            )
            db.add(profile)
            await db.flush()

            for title, desc, stack, repo, live, created_at, shared in row["projects"]:
                db.add(
                    Project(
                        student_profile_id=profile.id,
                        title=title,
                        description=desc,
                        tech_stack=stack,
                        repo_url=repo,
                        live_url=live,
                        created_at=created_at,
                        shared_at=created_at if shared else None,
                    )
                )

            for title, cat, issuer, desc, achieved_on, created_at, shared in row["achievements"]:
                db.add(
                    Achievement(
                        student_profile_id=profile.id,
                        title=title,
                        category=cat,
                        issuer=issuer,
                        description=desc,
                        achieved_on=achieved_on,
                        created_at=created_at,
                        shared_at=created_at if shared else None,
                    )
                )

            to_reindex.append(profile.id)
            created_students += 1

        # 3. Seed Notices
        now = datetime.now(timezone.utc)
        existing_titles = set((await db.execute(select(Notice.title))).scalars().all())
        if hod_user is not None:
            for idx, (title, body, days) in enumerate(NOTICES_DATA):
                if title in existing_titles:
                    continue
                posted = now - timedelta(hours=idx * 6)
                db.add(
                    Notice(
                        author_id=hod_user.id,
                        author_name=hod_user.full_name,
                        designation="Professor & HOD",
                        title=title,
                        body=body,
                        posted_at=posted,
                        expires_at=now + timedelta(days=days),
                    )
                )
                created_notices += 1

        await db.commit()

        # 4. Reindex RAG documents for newly created students
        for pid in to_reindex:
            await reindex_student_documents(db, pid)
        await db.commit()

    await engine.dispose()
    print(f"[OK] Seeded {created_faculty} faculty, {created_students} students, {created_notices} notices.")
    print(f"[OK] Indexed RAG documents for {len(to_reindex)} student profiles.")
    print(f"[INFO] Demo password for seeded accounts: {DEMO_PASS}")


if __name__ == "__main__":
    asyncio.run(seed())
