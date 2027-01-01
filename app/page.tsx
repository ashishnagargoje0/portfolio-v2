"use client";

import {
  ArrowDown,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BrainCircuit,
  BriefcaseBusiness,
  Check,
  Code2,
  FileText,
  Globe,
  Layers3,
  Landmark,
  Mail,
  Menu,
  MessageSquare,
  Search,
  Sparkles,
  Terminal,
  Wallet,
  X,
} from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";

const experiences = [
  {
    role: "AI Engineer & Full Stack Developer",
    company: "SmellStocks",
    type: "Freelance",
    date: "Jun 2026 — Present",
    color: "violet",
    description:
      "Building an AI-powered stock market analytics and algorithmic trading platform.",
    details: [
      "Developing full-stack application features and integrating frontend components with backend services.",
      "Building AI-powered stock analysis and trading insights using Python and data processing.",
      "Contributing to application architecture, API integration and platform development.",
    ],
    stack: ["Python", "AI / ML", "React", "APIs", "Data Analysis"],
    link: "https://smellstocks.in",
  },
  {
    role: "Full Stack Developer Intern",
    company: "Verdra",
    type: "Remote",
    date: "Jul 2025 — Dec 2025",
    color: "green",
    description:
      "Contributed to Verdra, an AI-powered sustainability and ESG platform helping businesses measure and reduce carbon emissions.",
    details: [
      "Built dashboard views to track emissions, energy usage, and Scope 1, 2, and 3 breakdowns.",
      "Developed pages and REST APIs for facilities, activity data, and emission factors.",
      "Contributed to AI features for emissions forecasting, ESG reporting, and target tracking.",
    ],
    stack: ["Next.js", "React.js", "Tailwind CSS", "FastAPI", "PostgreSQL"],
    link: "https://verdra.in",
  },
  {
    role: "React.js Frontend Developer",
    company: "SaathiBachat",
    type: "Freelancer",
    date: "Aug 2025 — Present",
    color: "green",
    description:
      "Worked on the frontend of SaathiBachat, focusing on responsive React.js interfaces and user-friendly experiences.",
    details: [
      "Developing responsive frontend components using React.js.",
      "Improving page layouts and user interactions across screen sizes.",
      "Integrating interface components with the application's user workflows.",
    ],
    stack: ["React.js", "JavaScript", "CSS", "Responsive UI"],
    link: "https://saathibachat.in",
  },

  {
    role: "Software Engineer",
    company: "Code Crushers",
    type: "Pune (Hybrid)",
    date: "Dec 2025 — Present",
    color: "blue",
    description:
      "Building scalable backend services and full-stack capabilities for an AgriTech e-commerce platform.",
    details: [
      "Developed backend services using Golang (Gin) and Python (FastAPI) for the Shetiseva AgriTech platform.",
      "Built REST APIs for authentication, products, categories, cart, orders, wishlist, and product reviews.",
      "Implemented JWT authentication and RBAC middleware for protected routes and admin operations.",
      "Designed MongoDB data models and developed search, filtering, pagination, stock management, and image upload.",
      "Containerized services with Docker and collaborated with the React.js frontend team on API integration and data consistency.",
    ],
    stack: ["Golang", "Gin", "Python", "FastAPI", "MongoDB", "PostgreSQL", "JWT", "REST APIs", "Docker"],
    link: "https://codecrushers.in",
  },
];

const projects = [
  {
    number: "00",
    name: "MPSC Edu — Spardha Abhyas",
    category: "FLAGSHIP / EDTECH / EXAM PREPARATION",
    description:
      "An independent bilingual (Marathi and English) learning platform for MPSC and UPSC aspirants. It brings together subject-wise notes, chapter learning, previous-year questions, mock-test practice, constitutional article flashcards, current-affairs revision and progress tools in one student-focused experience.",
    tech: ["React", "Vite", "JavaScript", "Supabase", "PostgreSQL", "PWA", "Offline-first", "Vercel", "Render"],
    link: "https://mpscedu.in/",
    icon: Landmark,
  },
  {
    number: "01",
    name: "Smart Gram Panchayat",
    category: "GOVTECH / FULL STACK",
    description:
      "Worked on a digital Gram Panchayat management platform with authentication, API development, database integration and administrative workflows to support local governance services.",
    tech: ["Go", "React", "PostgreSQL", "REST APIs"],
    link: "https://github.com/ashishnagargoje0",
    icon: Landmark,
  },
  {
    number: "02",
    name: "ChatRelay",
    category: "DEVELOPER TOOLS / AUTOMATION",
    description:
      "Built a Go-based Slack bot project integrating messaging workflows and automation to help teams communicate and handle routine tasks more efficiently.",
    tech: ["Golang", "Slack API", "Automation"],
    link: "https://github.com/ashishnagargoje0",
    icon: MessageSquare,
  },
  {
    number: "03",
    name: "JobSpy",
    category: "CAREER / JOB AUTOMATION",
    description:
      "Enhanced a job-search interface with job listings, freshers and experienced candidate filtering, search controls and CSV export for easier job discovery and data analysis.",
    tech: ["Python", "React", "Vite", "CSV"],
    link: "https://github.com/ashishnagargoje0/JobSpy",
    icon: Search,
  },
  {
    number: "11",
    name: "JobSpy V2",
    category: "CAREER / JOB DISCOVERY PLATFORM",
    description:
      "Built and deployed a full-stack job discovery workspace that aggregates live listings through JobSpy and HiringCafe integrations. Includes keyword and location search, freshers and experienced filters, source selection, saved jobs, search logs and CSV export, with a React/Vite frontend and FastAPI backend.",
    tech: ["Python", "FastAPI", "JobSpy", "HiringCafe MCP", "React", "Vite", "REST API", "CSV", "Render", "Vercel"],
    link: "https://jobspy0.vercel.app",
    icon: Search,
  },
  {
    number: "04",
    name: "AI Voice Calling Agent",
    category: "AI / VOICE AUTOMATION",
    description:
      'Building a self-hosted AI outbound calling agent collaboratively with Shaikh Faruk. Designed for natural, low-latency conversations with leads using an LLM, Speech-to-Text and Text-to-Speech pipeline.',
    tech: ["Python", "LLM", "Speech-to-Text", "Text-to-Speech"],
    link: "https://github.com/ashishnagargoje0",
    icon: BrainCircuit,
  },
  {
    number: "05",
    name: "Vedantra Foundation",
    category: "FREELANCE / NGO WEBSITE",
    description:
      "Built a responsive website for a foundation, presenting its mission, programs and outreach initiatives through a clean, content-first interface.",
    tech: ["Next.js", "Tailwind CSS", "Responsive Design"],
    link: "https://www.vedantrafoundation.org/",
    icon: Globe,
  },
  {
    number: "06",
    name: "Unique College of Nursing",
    category: "FREELANCE / EDUCATION WEBSITE",
    description:
      "Built a responsive institutional website covering nursing courses, admissions information and academic content, helping students and parents find information across devices.",
    tech: ["Next.js", "Tailwind CSS", "Responsive Design"],
    link: "https://uniquecollegeofnursingalephata.org/",
    icon: Landmark,
  },
  {
    number: "07",
    name: "gRPC-Kafka Microservice Platform",
    category: "BACKEND / MICROSERVICES",
    description:
      "Built an event-driven microservice platform with Go, gRPC, Apache Kafka and Protocol Buffers, including an HTTP/gRPC gateway, user management, streaming and structured error handling.",
    tech: ["Go", "gRPC", "Apache Kafka", "Protocol Buffers"],
    link: "https://github.com/ashishnagargoje0/grpc-kafka-microservice",
    icon: Layers3,
  },
  {
    number: "08",
    name: "WhatsApp Automation Tool",
    category: "AUTOMATION / CLI TOOL",
    description:
      "Created a CLI-based tool for personalized WhatsApp messaging with Excel/CSV integration and configurable delays for outreach workflows.",
    tech: ["Python", "Selenium", "Pandas", "Excel Automation"],
    link: "https://github.com/ashishnagargoje0/whatsapp_automation",
    icon: Terminal,
  },
  {
    number: "09",
    name: "WhatsApp Web Privacy Guard",
    category: "BROWSER EXTENSION / PRIVACY",
    description:
      'Collaboratively developing this open-source Chromium extension with Shaikh Faruk. It visually blurs WhatsApp Web chats, contacts, media and previews, with hover-to-peek controls and keyboard shortcuts.',
    tech: ["JavaScript", "CSS", "Chrome Extension", "Privacy"],
    link: "https://github.com/ashishnagargoje0/whatsapp-chat-hider",
    icon: Globe,
  },
  {
    number: "10",
    name: "Real-Time WebSocket Chat Application",
    category: "BACKEND / REAL-TIME MESSAGING",
    description:
      "Built a real-time chat service using Go, Gorilla WebSocket and Redis, featuring room-based messaging, user presence, message persistence and Redis pub/sub for cross-server broadcasting.",
    tech: ["Go", "Gorilla WebSocket", "Redis", "Pub/Sub"],
    link: "https://github.com/ashishnagargoje0/realtime-chat-service",
    icon: MessageSquare,
  },
];

const skills = [
  "Go / Golang",
  "Gin Framework",
  "REST APIs",
  "Microservices",
  "gRPC",
  "JWT Authentication",
  "WebSockets",
  "Apache Kafka",
  "RabbitMQ",
  "PostgreSQL",
  "MongoDB",
  "Redis",
  "SQL",
  "Docker",
  "Kubernetes",
  "AWS Fundamentals",
  "CI/CD",
  "Prometheus",
  "OpenTelemetry",
  "Linux",
  "Kali Linux",
  "Bash / Shell Scripting",
  "Networking",
  "TCP/IP",
  "DNS",
  "HTTP / HTTPS",
  "SSH",
  "Network Troubleshooting",
  "Git / GitHub",
  "Python",
  "AI / ML Integration",
  "LLM Integration",
  "React.js",
  "Next.js",
  "TypeScript",
  "JavaScript",
  "Tailwind CSS",
];

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <main>
      <nav className="navbar">
        <a className="brand" href="#home" aria-label="Ashish home">
          an<span>.</span>
        </a>

        <div className={`nav-links ${menuOpen ? "nav-open" : ""}`}>
          {[
            ["About", "#about"],
            ["Experience", "#experience"],
            ["Projects", "#projects"],
            ["Skills", "#skills"],
          ].map(([label, href]) => (
            <a key={href} href={href} onClick={() => setMenuOpen(false)}>
              {label}
            </a>
          ))}
          <a
            className="nav-contact"
            href="#contact"
            onClick={() => setMenuOpen(false)}
          >
            Let&apos;s talk <ArrowUpRight size={15} />
          </a>
        </div>

        <button
          className="mobile-menu"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </nav>

      <section className="hero section-wrap" id="home">
        <motion.div
          className="hero-copy"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <div className="availability">
            <span className="status-dot" />
            OPEN TO OPPORTUNITIES
          </div>

          <a
            className="eyebrow"
            href="/admin/login"
            aria-label="Open admin login"
            style={{ textDecoration: "none", cursor: "pointer" }}
          >
            HELLO, I&apos;M ASHISH NAGARGOJE
          </a>

          <h1>
            Building digital
            <br />
            products with
            <br />
            <span className="gradient-text">purpose & precision.</span>
          </h1>

          <p className="hero-description">
            Golang Backend Developer, Full Stack Engineer & AI enthusiast.
            I build reliable systems, thoughtful interfaces and products that
            solve real-world problems.
          </p>

          <div className="hero-actions">
            <a className="button button-primary" href="#projects">
              Explore my work <ArrowUpRight size={17} />
            </a>
            <a className="button button-secondary" href="#contact">
              Get in touch <ArrowDownRight size={17} />
            </a>
          </div>

          <div className="social-links">
            <a
              href="https://github.com/ashishnagargoje0"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
            >
              <Code2 size={18} /> GitHub
            </a>
            <a
              href="https://www.linkedin.com/in/ashishnagargoje0/"
              target="_blank"
              rel="noreferrer"
              aria-label="LinkedIn"
            >
              <Globe size={18} /> LinkedIn
            </a>
          </div>
        </motion.div>

        <motion.div
          className="hero-visual"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.15 }}
        >
          <div className="visual-glow" />
          <div className="code-card">
            <div className="code-topbar">
              <div className="window-dots">
                <i />
                <i />
                <i />
              </div>
              <span>developer.go</span>
              <Terminal size={15} />
            </div>

            <div className="code-content">
              <p className="code-comment">// A little about me</p>
              <p>
                <span className="code-purple">type</span>{" "}
                <span className="code-blue">Developer</span>{" "}
                <span className="code-muted">struct {"{"}</span>
              </p>
              <p className="code-indent">
                Focus <span className="code-muted">string</span>
              </p>
              <p className="code-indent">
                Backend <span className="code-muted">bool</span>
              </p>
              <p className="code-indent">
                AI <span className="code-muted">bool</span>
              </p>
              <p className="code-muted">{"}"}</p>
              <br />
              <p>
                <span className="code-purple">func</span>{" "}
                <span className="code-blue">main</span>() {"{"}
              </p>
              <p className="code-indent">
                build<span className="code-muted">("</span>
                <span className="code-green">something meaningful</span>
                <span className="code-muted">")</span>
              </p>
              <p>{"}"}</p>
              <div className="terminal-result">
                <span className="status-dot" /> Ready to build something great.
              </div>
            </div>
          </div>

          <div className="floating-tag tag-top">
            <BrainCircuit size={17} /> AI & Engineering
          </div>
          <div className="floating-tag tag-bottom">
            <Code2 size={17} /> Go · APIs · Systems
          </div>
        </motion.div>

        <a className="scroll-cue" href="#about">
          <span /> SCROLL TO EXPLORE
        </a>
      </section>

      <section className="intro-strip">
        <div className="section-wrap strip-inner">
          <span>BACKEND ENGINEERING</span>
          <i />
          <span>FULL STACK DEVELOPMENT</span>
          <i />
          <span>AI-POWERED PRODUCTS</span>
          <i />
          <span>OPEN SOURCE</span>
        </div>
      </section>

      <section className="section-wrap section-block" id="about">
        <div className="section-heading">
          <p className="eyebrow">01 / ABOUT ME</p>
          <h2>
            Engineering ideas
            <br />
            into <span className="gradient-text">reality.</span>
          </h2>
        </div>

        <div className="about-grid">
          <div className="about-copy">
            <p>
              I&apos;m a developer who enjoys solving practical problems
              through software. My work spans backend engineering, full-stack
              development and AI-powered applications.
            </p>
            <p>
              From building APIs and data-driven platforms to crafting
              responsive web experiences, I focus on writing maintainable code
              and creating products people can actually use.
            </p>
            <a className="text-link" href="#experience">
              More about my journey <ArrowRight size={16} />
            </a>
          </div>

          <div className="about-stats">
            <div className="stat-card">
              <Code2 size={22} />
              <h3>Backend</h3>
              <p>APIs, services & system design</p>
            </div>
            <div className="stat-card">
              <BrainCircuit size={22} />
              <h3>AI & Data</h3>
              <p>Intelligent, data-driven products</p>
            </div>
            <div className="stat-card">
              <Layers3 size={22} />
              <h3>Full Stack</h3>
              <p>End-to-end product development</p>
            </div>
            <div className="stat-card">
              <Sparkles size={22} />
              <h3>Clean UI</h3>
              <p>Responsive, polished experiences</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section-wrap section-block" id="experience">
        <div className="section-heading">
          <p className="eyebrow">02 / EXPERIENCE</p>
          <h2>
            Where I&apos;ve been
            <br />
            <span className="gradient-text">building things.</span>
          </h2>
          <p className="section-subtitle">
            A selection of my professional work and development experience.
          </p>
        </div>

        <div className="experience-list">
          {experiences.map((item, index) => (
            <motion.article
              className="experience-card"
              key={item.company}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{ duration: 0.45, delay: index * 0.08 }}
            >
              <div className={`experience-icon ${item.color}`}>
                {item.company === "SmellStocks" ? (
                  <img
                    className="company-logo"
                    src="/images/Smellstackslogo.jpeg"
                    alt="SmellStocks logo"
                  />
                ) : item.company === "Verdra" ? (
                  <img
                    className="company-logo"
                    src="/images/verdralogo.png"
                    alt="Verdra logo"
                  />
                ) : item.company === "Seva Pathology Lab" ? (
  <img
    className="company-logo"
    src="/images/sevapathlogylogo.jpg"
    alt="Seva Pathology Lab logo"
  />
) : item.company === "SaathiBachat" ? (
                  <img
                    className="company-logo"
                    src="/images/saathibachatlogo.png"
                    alt="SaathiBachat logo"
                  />
                ) : (
                  <img
                    className="company-logo"
                    src="/images/codecrusherslogo.jpeg"
                    alt="Code Crushers logo"
                  />
                )}
              </div>

              <div className="experience-main">
                <div className="experience-title-row">
                  <div>
                    <h3>{item.role}</h3>
                    <p className="company-line">
                      {item.company} <span>· {item.type}</span>
                    </p>
                  </div>
                  <span className="experience-date">{item.date}</span>
                </div>

                <p className="experience-description">{item.description}</p>

                <ul className="experience-details">
                  {item.details.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>

                <div className="tag-list">
                  {item.stack.map((tech) => (
                    <span key={tech}>{tech}</span>
                  ))}
                </div>

                <a
                  className="text-link experience-link"
                  href={item.link}
                  target="_blank"
                  rel="noreferrer"
                >
                  Explore company <ArrowUpRight size={15} />
                </a>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      <section className="section-wrap section-block" id="projects">
        <div className="section-heading project-heading">
          <div>
            <p className="eyebrow">03 / SELECTED WORK</p>
            <h2>
              Projects with
              <br />
              <span className="gradient-text">a purpose.</span>
            </h2>
          </div>
          <a
            className="text-link"
            href="https://github.com/ashishnagargoje0"
            target="_blank"
            rel="noreferrer"
          >
            More on GitHub <ArrowUpRight size={16} />
          </a>
        </div>

        <div className="project-grid">
          {projects.map((project, index) => {
            const Icon = project.icon;

            return (
              <motion.a
                className="project-card"
                href={project.link}
                target="_blank"
                rel="noreferrer"
                key={project.number}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.4, delay: index * 0.07 }}
              >
                <div className="project-card-top">
                  <span>{project.number} / {project.category}</span>
                  <ArrowUpRight size={19} />
                </div>
                <div className="project-art">
                  <div className="project-art-orbit orbit-one" />
                  <div className="project-art-orbit orbit-two" />
                  <Icon size={43} strokeWidth={1.25} />
                </div>
                <h3>{project.name}</h3>
                <p>{project.description}</p>
                <div className="tag-list">
                  {project.tech.map((tech) => (
                    <span key={tech}>{tech}</span>
                  ))}
                </div>
              </motion.a>
            );
          })}
        </div>
      </section>

      <section className="section-wrap section-block" id="skills">
        <div className="section-heading">
          <p className="eyebrow">04 / TECH STACK</p>
          <h2>
            Tools of my
            <br />
            <span className="gradient-text">trade.</span>
          </h2>
        </div>

        <div className="skills-panel">
          <div className="skills-intro">
            <Terminal size={25} />
            <h3>Technologies I work with</h3>
            <p>
              Tools and technologies used across my development work and
              personal projects.
            </p>
          </div>
          <div className="skills-list">
            {skills.map((skill) => (
              <span key={skill}>
                <span className="skill-dot" />
                {skill}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="section-wrap contact-section" id="contact">
        <div className="contact-card">
          <div className="contact-glow" />
          <p className="eyebrow">05 / HAVE A PROJECT IN MIND?</p>
          <h2>
            Let&apos;s build
            <br />
            <span className="gradient-text">something great.</span>
          </h2>
          <p className="contact-description">
            Open to interesting projects, engineering opportunities and
            conversations about technology.
          </p>

          <div className="contact-actions">
            <a className="button button-primary" href="mailto:ashishnagargoje308@gmail.com">
              <Mail size={17} /> Email me
            </a>
            <a
              className="button button-secondary"
              href="https://www.linkedin.com/in/ashishnagargoje0/"
              target="_blank"
              rel="noreferrer"
            >
              <Globe size={17} /> Connect on LinkedIn
            </a>
          </div>
        </div>
      </section>

      <footer className="footer section-wrap">
        <a className="brand" href="#home">
          an<span>.</span>
        </a>
        <p>Designed & built with care.</p>
        <a
          href="https://github.com/ashishnagargoje0"
          target="_blank"
          rel="noreferrer"
          aria-label="GitHub profile"
        >
          <Code2 size={19} />
        </a>
        <span className="copyright">
          © {2026} Ashish Nagargoje
        </span>
      </footer>
    </main>
  );
}
