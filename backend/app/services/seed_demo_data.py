import asyncio
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password
from app.db.session import AsyncSessionLocal
from app.models.profile import Achievement, Project, StudentProfile
from app.models.user import AccountStatus, User, UserRole
from app.services.rag_service import reindex_student_documents

DEMO_PASSWORD = "StudentPass123!"

DEMO_STUDENTS = [
    {
        "email": "ananya.verma@univ.edu",
        "full_name": "Ananya Verma",
        "roll_number": "CS2023-001",
        "department": "Computer Science",
        "year_of_study": 4,
        "cgpa": 9.48,
        "headline": "AI Systems & Retrieval-Augmented Generation Engineer",
        "bio": "Final-year CS researcher building low-latency RAG pipelines, evaluation harnesses, and scalable FastAPI microservices.",
        "skills": ["Python", "PyTorch", "FastAPI", "PostgreSQL", "pgvector", "Docker", "RAG"],
        "github_url": "https://github.com/ananya-verma",
        "linkedin_url": "https://linkedin.com/in/ananya-verma",
        "resume_summary": "ML Systems Intern at ScaleLabs; lead author on campus semantic retrieval benchmark paper.",
        "projects": [
            {
                "title": "MedQuery RAG Copilot",
                "description": "Hybrid BM25 + dense vector clinical QA assistant over 40,000 PubMed abstracts with citation grounding.",
                "tech_stack": ["Python", "FastAPI", "PostgreSQL", "PyTorch", "React"],
                "repo_url": "https://github.com/ananya-verma/medquery-rag",
            },
            {
                "title": "VectorBench Evaluator",
                "description": "Automated latency and recall@k benchmarking CLI for pgvector, Qdrant, and FAISS indexes.",
                "tech_stack": ["Python", "Docker", "PostgreSQL"],
                "repo_url": "https://github.com/ananya-verma/vectorbench",
            },
        ],
        "achievements": [
            {
                "title": "Smart India Hackathon National Winner",
                "category": "hackathon",
                "issuer": "MoE Innovation Cell",
                "description": "Won 1st place among 240 teams for an accessible multilingual AI campus assistant.",
                "achieved_on": "2026-08",
            },
            {
                "title": "ACL Student Research Workshop Paper",
                "category": "publication",
                "issuer": "ACL",
                "description": "Published work on chunking strategies for technical documentation retrieval.",
                "achieved_on": "2026-05",
            },
        ],
    },
    {
        "email": "arjun.mehta@univ.edu",
        "full_name": "Arjun Mehta",
        "roll_number": "CS2023-014",
        "department": "Computer Science",
        "year_of_study": 4,
        "cgpa": 8.92,
        "headline": "Full-Stack Cloud & Distributed Systems Developer",
        "bio": "Passionate about resilient backend architectures, Kubernetes deployments, and crisp TypeScript interfaces.",
        "skills": ["TypeScript", "React", "Node.js", "Go", "PostgreSQL", "Kubernetes", "Redis"],
        "github_url": "https://github.com/arjun-mehta",
        "linkedin_url": "https://linkedin.com/in/arjun-mehta",
        "resume_summary": "Backend Engineering Intern at CloudGrid; built real-time webhook delivery engine handling 50k req/min.",
        "projects": [
            {
                "title": "PulseQueue Distributed Broker",
                "description": "Lightweight Go message broker with dead-letter queues, retries, and a live React observability dashboard.",
                "tech_stack": ["Go", "Redis", "React", "Docker"],
                "repo_url": "https://github.com/arjun-mehta/pulsequeue",
            }
        ],
        "achievements": [
            {
                "title": "AWS Certified Solutions Architect – Associate",
                "category": "certification",
                "issuer": "Amazon Web Services",
                "description": "Scored 910/1000 on the SAA-C03 certification exam.",
                "achieved_on": "2026-04",
            }
        ],
    },
    {
        "email": "meera.iyer@univ.edu",
        "full_name": "Meera Iyer",
        "roll_number": "DS2023-003",
        "department": "Data Science",
        "year_of_study": 4,
        "cgpa": 9.31,
        "headline": "Applied ML Scientist & Time-Series Forecasting Specialist",
        "bio": "Combining statistical modeling and deep learning to solve climate, energy, and healthcare forecasting problems.",
        "skills": ["Python", "Scikit-learn", "TensorFlow", "SQL", "Pandas", "Airflow", "Tableau"],
        "github_url": "https://github.com/meera-iyer",
        "linkedin_url": "https://linkedin.com/in/meera-iyer",
        "resume_summary": "Data Science Intern at HelioEnergy; improved 72-hour solar load forecast accuracy by 14%.",
        "projects": [
            {
                "title": "GridCast Solar Forecaster",
                "description": "End-to-end Airflow pipeline and Transformer model predicting regional solar output across 18 substations.",
                "tech_stack": ["Python", "TensorFlow", "Airflow", "PostgreSQL"],
                "repo_url": "https://github.com/meera-iyer/gridcast",
            }
        ],
        "achievements": [
            {
                "title": "Kaggle Silver Medal – Energy Demand Challenge",
                "category": "award",
                "issuer": "Kaggle",
                "description": "Finished in the top 3% out of 3,200 competing teams worldwide.",
                "achieved_on": "2026-07",
            }
        ],
    },
    {
        "email": "rohan.patel@univ.edu",
        "full_name": "Rohan Patel",
        "roll_number": "EC2024-008",
        "department": "Electronics",
        "year_of_study": 3,
        "cgpa": 8.76,
        "headline": "Autonomous Robotics & Embedded Firmware Engineer",
        "bio": "Building SLAM-enabled ground rovers, ROS2 navigation stacks, and ultra-low-power sensor networks.",
        "skills": ["C++", "ROS2", "Embedded Linux", "STM32", "Python", "LiDAR", "PCB Design"],
        "github_url": "https://github.com/rohan-patel",
        "linkedin_url": "https://linkedin.com/in/rohan-patel",
        "resume_summary": "Robotics Club Lead; mentored 30+ juniors in ROS2, Gazebo simulation, and custom PCB fabrication.",
        "projects": [
            {
                "title": "TerraBot Autonomous Rover",
                "description": "LiDAR SLAM rover built with ROS2 Nav2 and Jetson Orin for autonomous greenhouse inspection.",
                "tech_stack": ["C++", "ROS2", "Linux", "Python"],
                "repo_url": "https://github.com/rohan-patel/terrabot",
            }
        ],
        "achievements": [
            {
                "title": "IEEE Robotics Regional Champion",
                "category": "hackathon",
                "issuer": "IEEE Robotics Society",
                "description": "Best autonomous navigation stack across 42 engineering colleges.",
                "achieved_on": "2026-03",
            }
        ],
    },
    {
        "email": "sneha.kulkarni@univ.edu",
        "full_name": "Sneha Kulkarni",
        "roll_number": "CS2024-022",
        "department": "Computer Science",
        "year_of_study": 3,
        "cgpa": 9.12,
        "headline": "Cybersecurity Researcher & Backend Engineer",
        "bio": "Focused on application security, OAuth2/JWT hardening, zero-trust APIs, and automated vulnerability scanning.",
        "skills": ["Python", "FastAPI", "Rust", "OAuth2", "Linux", "Wireshark", "Docker"],
        "github_url": "https://github.com/sneha-kulkarni",
        "linkedin_url": "https://linkedin.com/in/sneha-kulkarni",
        "resume_summary": "Security Research Fellow; disclosed 2 open-source auth bypass issues responsibly.",
        "projects": [
            {
                "title": "AuthGuard API Auditor",
                "description": "Automated OpenAPI scanner that flags missing RBAC guards, weak JWT configs, and injection risks.",
                "tech_stack": ["Python", "FastAPI", "Rust"],
                "repo_url": "https://github.com/sneha-kulkarni/authguard",
            }
        ],
        "achievements": [
            {
                "title": "CTF National Finalist – Top 5",
                "category": "award",
                "issuer": "NullCon Security",
                "description": "Led web exploitation and cryptography track for the university CTF team.",
                "achieved_on": "2026-02",
            }
        ],
    },
    {
        "email": "kabir.nair@univ.edu",
        "full_name": "Kabir Nair",
        "roll_number": "DS2024-011",
        "department": "Data Science",
        "year_of_study": 3,
        "cgpa": 8.65,
        "headline": "Computer Vision & Edge AI Developer",
        "bio": "Quantizing vision models to run smoothly on mobile and edge devices for agriculture and accessibility.",
        "skills": ["Python", "OpenCV", "PyTorch", "ONNX", "FastAPI", "React", "Docker"],
        "github_url": "https://github.com/kabir-nair",
        "linkedin_url": "https://linkedin.com/in/kabir-nair",
        "resume_summary": "Computer Vision Intern at AgroSense; compressed crop disease classifier by 68% using ONNX INT8.",
        "projects": [
            {
                "title": "LeafLens Crop Diagnostics",
                "description": "Mobile-ready plant disease detector delivering offline inference in under 90ms per frame.",
                "tech_stack": ["PyTorch", "ONNX", "OpenCV", "FastAPI"],
                "repo_url": "https://github.com/kabir-nair/leaflens",
            }
        ],
        "achievements": [
            {
                "title": "Google Developer Groups AI Build Winner",
                "category": "hackathon",
                "issuer": "GDG Campus",
                "description": "Awarded Best Social Impact AI project at the annual campus build sprint.",
                "achieved_on": "2026-09",
            }
        ],
    },
    {
        "email": "divya.reddy@univ.edu",
        "full_name": "Divya Reddy",
        "roll_number": "EC2023-004",
        "department": "Electronics",
        "year_of_study": 4,
        "cgpa": 9.24,
        "headline": "VLSI Design & Low-Power IoT Architect",
        "bio": "Specializing in RTL verification, FPGA prototyping, and energy-harvesting wireless sensor nodes.",
        "skills": ["Verilog", "SystemVerilog", "FPGA", "C", "LoRaWAN", "MATLAB", "Python"],
        "github_url": "https://github.com/divya-reddy",
        "linkedin_url": "https://linkedin.com/in/divya-reddy",
        "resume_summary": "Hardware Engineering Intern at SiliconWave; verified DMA controller IP blocks on Xilinx Artix-7.",
        "projects": [
            {
                "title": "SolarMesh Campus Telemetry",
                "description": "LoRaWAN sensor mesh tracking micro-climate and rooftop solar efficiency across 12 campus buildings.",
                "tech_stack": ["C", "LoRaWAN", "Python", "PostgreSQL"],
                "repo_url": "https://github.com/divya-reddy/solarmesh",
            }
        ],
        "achievements": [
            {
                "title": "Best Undergraduate Hardware Thesis",
                "category": "award",
                "issuer": "Department of Electronics",
                "description": "Recognized for ultra-low-power RISC-V accelerator prototype achieving 3.1x energy savings.",
                "achieved_on": "2026-06",
            }
        ],
    },
    {
        "email": "vikram.joshi@univ.edu",
        "full_name": "Vikram Joshi",
        "roll_number": "ME2023-009",
        "department": "Mechanical Engineering",
        "year_of_study": 4,
        "cgpa": 8.84,
        "headline": "EV Powertrain & CAD Simulation Engineer",
        "bio": "Designing electric drivetrain enclosures, battery thermal management loops, and CFD-optimized aero kits.",
        "skills": ["SolidWorks", "ANSYS", "MATLAB", "Python", "Battery BMS", "CFD", "3D Printing"],
        "github_url": "https://github.com/vikram-joshi",
        "linkedin_url": "https://linkedin.com/in/vikram-joshi",
        "resume_summary": "Captain of the university Formula Electric racing team overseeing chassis and thermal simulations.",
        "projects": [
            {
                "title": "AeroPack EV Battery Cooler",
                "description": "Liquid-cooled lithium pack enclosure reducing peak cell temperature by 11°C under endurance load.",
                "tech_stack": ["SolidWorks", "ANSYS", "MATLAB"],
                "repo_url": "https://github.com/vikram-joshi/aeropack-ev",
            }
        ],
        "achievements": [
            {
                "title": "Formula Bharat Electric – Best Engineering Design",
                "category": "award",
                "issuer": "Formula Bharat",
                "description": "Ranked #2 overall in design review among 55 electric racing teams.",
                "achieved_on": "2026-01",
            }
        ],
    },
    {
        "email": "ishita.bose@univ.edu",
        "full_name": "Ishita Bose",
        "roll_number": "ME2024-017",
        "department": "Mechanical Engineering",
        "year_of_study": 3,
        "cgpa": 9.05,
        "headline": "Mechatronics & Smart Manufacturing Innovator",
        "bio": "Bridging mechanical prototyping, PLC automation, and predictive maintenance analytics.",
        "skills": ["AutoCAD", "SolidWorks", "Python", "Arduino", "CNC", "Digital Twin", "SQL"],
        "github_url": "https://github.com/ishita-bose",
        "linkedin_url": "https://linkedin.com/in/ishita-bose",
        "resume_summary": "Manufacturing Analytics Intern at ForgeWorks; reduced CNC downtime by 18% with vibration anomaly alerts.",
        "projects": [
            {
                "title": "TwinFactory Predictive Monitor",
                "description": "Real-time digital twin dashboard tracking spindle vibration and predicting bearing wear 48 hours ahead.",
                "tech_stack": ["Python", "Arduino", "SQL", "React"],
                "repo_url": "https://github.com/ishita-bose/twinfactory",
            }
        ],
        "achievements": [
            {
                "title": "Women in Engineering Excellence Scholarship",
                "category": "award",
                "issuer": "National Engineering Council",
                "description": "Awarded merit scholarship for leadership in sustainable manufacturing research.",
                "achieved_on": "2026-03",
            }
        ],
    },
    {
        "email": "zoya.khan@univ.edu",
        "full_name": "Zoya Khan",
        "roll_number": "CS2025-031",
        "department": "Computer Science",
        "year_of_study": 2,
        "cgpa": 9.18,
        "headline": "Frontend Design Engineer & Accessibility Advocate",
        "bio": "Crafting fast, inclusive React and Tailwind interfaces with a focus on design systems and crisp typography.",
        "skills": ["React", "TypeScript", "Tailwind CSS", "Next.js", "Figma", "WCAG", "FastAPI"],
        "github_url": "https://github.com/zoya-khan",
        "linkedin_url": "https://linkedin.com/in/zoya-khan",
        "resume_summary": "Open-source contributor to UI component libraries; leading the campus design engineering guild.",
        "projects": [
            {
                "title": "AccessiKit Component Library",
                "description": "WCAG 2.2 AA compliant React + Tailwind UI primitives with keyboard navigation and screen-reader tests.",
                "tech_stack": ["React", "TypeScript", "Tailwind CSS"],
                "repo_url": "https://github.com/zoya-khan/accessikit",
            }
        ],
        "achievements": [
            {
                "title": "Open Source Summer Fellow",
                "category": "certification",
                "issuer": "Web Accessibility Initiative",
                "description": "Completed 12-week fellowship improving keyboard focus traps across 18 OSS repos.",
                "achieved_on": "2026-08",
            }
        ],
    },
]


async def seed_demo_students(db: AsyncSession) -> tuple[int, int]:
    created_count = 0
    skipped_count = 0
    now = datetime.now(timezone.utc)
    hashed_pw = hash_password(DEMO_PASSWORD)

    for data in DEMO_STUDENTS:
        existing = (
            await db.execute(select(User).where(User.email == data["email"]))
        ).scalar_one_or_none()
        if existing is not None:
            skipped_count += 1
            continue

        user = User(
            email=data["email"],
            full_name=data["full_name"],
            password_hash=hashed_pw,
            role=UserRole.STUDENT,
            status=AccountStatus.ACTIVE,
            verified_at=now,
        )
        db.add(user)
        await db.flush()

        profile = StudentProfile(
            user_id=user.id,
            roll_number=data["roll_number"],
            department=data["department"],
            year_of_study=data["year_of_study"],
            cgpa=data["cgpa"],
            headline=data["headline"],
            bio=data["bio"],
            skills=data["skills"],
            github_url=data["github_url"],
            linkedin_url=data["linkedin_url"],
            resume_summary=data["resume_summary"],
        )
        db.add(profile)
        await db.flush()

        for proj in data["projects"]:
            db.add(
                Project(
                    student_profile_id=profile.id,
                    title=proj["title"],
                    description=proj["description"],
                    tech_stack=proj["tech_stack"],
                    repo_url=proj.get("repo_url"),
                )
            )
        for ach in data["achievements"]:
            db.add(
                Achievement(
                    student_profile_id=profile.id,
                    title=ach["title"],
                    category=ach["category"],
                    issuer=ach["issuer"],
                    description=ach["description"],
                    achieved_on=ach["achieved_on"],
                )
            )
        await db.flush()
        await reindex_student_documents(db, profile.id)
        created_count += 1

    await db.commit()
    return created_count, skipped_count


async def main() -> None:
    async with AsyncSessionLocal() as session:
        created, skipped = await seed_demo_students(session)
        print(f"[OK] Demo students created={created}, skipped={skipped} (password: {DEMO_PASSWORD})")


if __name__ == "__main__":
    asyncio.run(main())
