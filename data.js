// WIRELESS: The Evolution of Mobile Communication, 1G to 7G
// Single source of truth for all content. 1G–5G established; 6G projection; 7G speculative.

const GENERATIONS = [
    {
        id: 1,
        name: "1G",
        era: "1979–1990s",
        status: "ESTABLISHED",
        category: "ANALOG",
        color: "amber",
        launch: { year: 1979, place: "Tokyo, Japan", who: "NTT" },
        specs: {
            frequency: "~800–900 MHz",
            dataRate: "Voice only (~2.4 kbps often cited)",
            latency: "Not applicable (analog voice)",
            access: "FDMA",
            tech: "Analog FM voice"
        },
        iconicHandset: "Motorola DynaTAC 8000X (1983, ~$3,995, ~30 min talk time)",
        facts: {
            advantages: [
                "First cellular networks: calls handed over between cells",
                "Voice calls on the move, away from fixed lines"
            ],
            limitations: [
                "No encryption: calls could be intercepted with radio scanners",
                "Low capacity: one frequency channel per call",
                "Incompatible national systems, no roaming standard",
                "Bulky, expensive handsets with poor battery life"
            ],
            applications: [
                "Car phones",
                "Business voice calls"
            ]
        },
        demo: "eavesdrop",
        chapterContent: {
            whatChanged: "1G took the phone off the wall and into the car, then the hand. Voice moved onto the airwaves as analog FM — and anyone with a scanner could listen.",
            sources: [1, 7]
        }
    },
    {
        id: 2,
        name: "2G",
        era: "1991–2000s",
        status: "ESTABLISHED",
        category: "DIGITAL",
        color: "amber",
        launch: { year: 1991, place: "Finland", who: "Radiolinja (GSM)" },
        specs: {
            frequency: "GSM 900/1800 MHz (850/1900 MHz in the Americas)",
            dataRate: "9.6–14.4 kbps; GPRS (2.5G) up to ~114 kbps; EDGE (2.75G) up to ~384 kbps",
            latency: "Hundreds of ms for data (GPRS/EDGE)",
            access: "TDMA (GSM) / CDMA (IS-95)",
            tech: "Digital voice with encryption"
        },
        iconicHandset: "Nokia 3310 (2000)",
        facts: {
            advantages: [
                "Digital encryption made casual eavesdropping far harder",
                "SIM cards separated the subscriber from the handset",
                "International roaming across GSM networks",
                "SMS: first message sent December 1992 ('Merry Christmas')",
                "Better capacity and battery life than analog"
            ],
            limitations: [
                "SMS limited to 160 characters (GSM 7-bit alphabet)",
                "Very slow data, unsuited to multimedia",
                "Circuit-switched design, inefficient for internet traffic"
            ],
            applications: [
                "SMS text messaging",
                "WAP mobile browsing",
                "MMS picture messages"
            ]
        },
        demo: "sms",
        chapterContent: {
            whatChanged: "Voice became digital: encrypted, compressed and squeezed into time slots. SMS, almost an afterthought in the standard, became the first mass-market mobile data service.",
            sources: [1, 2, 3]
        }
    },
    {
        id: 3,
        name: "3G",
        era: "2001–2010s",
        status: "ESTABLISHED",
        category: "BROADBAND",
        color: "amber",
        launch: { year: 2001, place: "Japan", who: "NTT DoCoMo (FOMA)" },
        specs: {
            frequency: "Core band around 2.1 GHz (UMTS)",
            dataRate: "384 kbps–2 Mbps; HSPA up to 14.4 Mbps; HSPA+ up to 42 Mbps",
            latency: "~100 ms+ (improved with HSPA)",
            access: "WCDMA (UMTS) / CDMA2000",
            tech: "Wideband CDMA under ITU IMT-2000"
        },
        iconicHandset: "iPhone 3G (2008)",
        facts: {
            advantages: [
                "First practical mobile internet",
                "Video calling",
                "App ecosystems: Apple App Store and Android Market (2008)",
                "Map navigation and email on the move"
            ],
            limitations: [
                "Expensive spectrum licences",
                "High power consumption, short battery life",
                "Patchy coverage outside cities"
            ],
            applications: [
                "Mobile web browsing",
                "Email on the go",
                "Map navigation",
                "Early app stores"
            ]
        },
        demo: "loading",
        chapterContent: {
            whatChanged: "3G was designed for data, not just voice. Megabit speeds and HSPA upgrades turned the phone into a pocket web browser and gave birth to the app store.",
            sources: [1, 2, 3]
        }
    },
    {
        id: 4,
        name: "4G",
        era: "2009–present",
        status: "ESTABLISHED",
        category: "BROADBAND",
        color: "amber",
        launch: { year: 2009, place: "Stockholm (Sweden) & Oslo (Norway)", who: "TeliaSonera" },
        specs: {
            frequency: "Roughly 700 MHz–2.6 GHz (LTE bands)",
            dataRate: "IMT-Advanced targets: 100 Mbps high mobility, 1 Gbps low mobility (met by LTE-Advanced)",
            latency: "~30–50 ms",
            access: "OFDMA (downlink) / SC-FDMA (uplink)",
            tech: "LTE, MIMO, all-IP core, VoLTE"
        },
        iconicHandset: "iPhone 5 (2012, first LTE iPhone)",
        facts: {
            advantages: [
                "HD video streaming became routine",
                "Low cost per GB: mobile data became a daily utility",
                "MIMO: multiple antennas carry parallel data streams",
                "All-IP core: voice carried as data (VoLTE)",
                "India: Reliance Jio's 2016 launch made mobile data mass-market"
            ],
            limitations: [
                "Congestion in dense urban areas",
                "~30–50 ms latency too high for real-time control",
                "Limited capacity for massive numbers of IoT devices"
            ],
            applications: [
                "HD video streaming",
                "Ride-hailing apps",
                "Mobile payments (UPI in India)",
                "Messaging and social media",
                "Video calls"
            ]
        },
        demo: "ofdm",
        chapterContent: {
            whatChanged: "LTE threw out circuit-switched voice and went all-IP. OFDMA split the channel into many narrow subcarriers and MIMO added parallel streams, making mobile broadband cheap enough for everyone.",
            sources: [1, 2, 3, 4]
        }
    },
    {
        id: 5,
        name: "5G",
        era: "2019–present",
        status: "ESTABLISHED",
        category: "BROADBAND",
        color: "amber",
        launch: { year: 2019, place: "South Korea & USA (April); India 1 Oct 2022", who: "Commercial operators (3GPP Release 15 NR)" },
        specs: {
            frequency: "FR1 (sub-7 GHz) + FR2 (mmWave, 24 GHz+)",
            dataRate: "IMT-2020 targets: 20 Gbps peak DL, 10 Gbps UL, 100 Mbps user-experienced",
            latency: "1 ms user-plane target (URLLC)",
            access: "CP-OFDM (DL/UL), DFT-s-OFDM (UL); TDD & FDD",
            tech: "NR (New Radio), Massive MIMO, beamforming, network slicing, edge computing"
        },
        iconicHandset: "Samsung Galaxy S10 5G (2019)",
        facts: {
            advantages: [
                "Massive MIMO antenna arrays serve many users at once",
                "Beamforming steers radio energy toward each user, cutting interference",
                "Network slicing: separate virtual networks for eMBB, URLLC and mMTC",
                "1 ms latency target enables real-time control",
                "Target of 1 million devices per km² for massive IoT"
            ],
            limitations: [
                "mmWave (FR2) has short range and poor wall penetration, so it needs dense small cells",
                "High deployment cost",
                "Higher device power consumption",
                "Real-world speeds are far below the 20 Gbps peak target"
            ],
            applications: [
                "Fixed wireless access (home broadband)",
                "Smart factories",
                "Connected vehicles",
                "AR/VR streaming",
                "Large-scale IoT and smart cities"
            ]
        },
        demo: "beamforming",
        chapterContent: {
            whatChanged: "5G is less about one fast phone and more about flexibility: beams aimed at individual users, mmWave spectrum, and one physical network sliced into many virtual ones for different jobs.",
            sources: [1, 2, 3, 4, 5]
        }
    },
    {
        id: 6,
        name: "6G",
        era: "~2030 (expected)",
        status: "PROJECTION",
        category: "FUTURE",
        color: "teal",
        launch: { year: null, place: "Framework: ITU-R Recommendation M.2160 (IMT-2030, 2023)", who: "ITU-R / 3GPP (studies from Release 20)" },
        specs: {
            frequency: "Under study: upper mid-band (~7–24 GHz), sub-THz (100+ GHz)",
            dataRate: "Research targets up to ~1 Tbps peak (not standardised)",
            latency: "Sub-millisecond (research target)",
            access: "Not yet defined",
            tech: "Envisioned: AI-native networks, integrated sensing & communication"
        },
        iconicHandset: "None yet",
        facts: {
            advantages: [
                "Envisioned: AI built into the network to self-optimise",
                "Envisioned: integrated sensing and communication (radio as a sensor)",
                "Envisioned: holographic and immersive communication",
                "Envisioned: real-time digital twins",
                "Envisioned: satellite–terrestrial integration"
            ],
            limitations: [
                "Sub-THz signals suffer severe propagation loss, so range is short",
                "Energy efficiency at very high data rates is unsolved",
                "Security of AI-driven networks is an open question",
                "Commercial chipsets and devices are not yet available",
                "Global spectrum allocation still to be agreed"
            ],
            applications: [
                "Envisioned: holographic telepresence",
                "Envisioned: autonomous systems at scale",
                "Envisioned: digital twins of cities and factories",
                "Envisioned: ubiquitous coverage via satellites",
                "Envisioned: tactile internet (remote haptic control)"
            ]
        },
        demo: "spectrum",
        chapterContent: {
            whatChanged: "6G is being defined now. ITU's IMT-2030 framework adds sensing and AI to communication as core goals, but every number here is a target, not a measurement.",
            sources: [1, 2, 5, 6]
        }
    },
    {
        id: 7,
        name: "7G",
        era: "Undefined",
        status: "SPECULATIVE",
        category: "FUTURE",
        color: "teal",
        launch: { year: null, place: "None", who: "No standards body or framework exists" },
        specs: {
            frequency: "Not defined",
            dataRate: "Not defined",
            latency: "Not defined",
            access: "Not defined",
            tech: "Speculative concepts only"
        },
        iconicHandset: "None",
        facts: {
            advantages: [
                "Speculative: fully integrated space-air-ground-sea networks",
                "Speculative: quantum communication for tamper-evident security",
                "Speculative: brain–computer interfaces",
                "Speculative: ambient intelligence in everyday surfaces"
            ],
            limitations: [
                "No standard, framework or timeline exists",
                "Underlying technologies are still at the research stage",
                "Cost, regulation and societal acceptance unknown"
            ],
            applications: [
                "Speculative: direct neural interfaces",
                "Speculative: planet-scale sensor networks",
                "Speculative: quantum-secured global communication"
            ]
        },
        demo: "speculation",
        chapterContent: {
            whatChanged: "Nothing yet. 7G is a name for questions, not a technology: everything in this chapter is speculation drawn from research and futurist discussion.",
            sources: [6]
        }
    }
];

const MILESTONES = [
    { year: 1979, event: "NTT launches the first cellular network (1G)", place: "Tokyo, Japan", generation: "1G" },
    { year: 1983, event: "AMPS commercial launch", place: "Chicago, USA", generation: "1G" },
    { year: 1983, event: "Motorola DynaTAC 8000X goes on sale", place: "USA", generation: "1G" },
    { year: 1991, event: "First GSM network goes live (Radiolinja)", place: "Finland", generation: "2G" },
    { year: 1992, event: "First SMS sent ('Merry Christmas')", place: "UK", generation: "2G" },
    { year: 2001, event: "NTT DoCoMo launches FOMA (3G)", place: "Japan", generation: "3G" },
    { year: 2008, event: "iPhone 3G and App Store launch", place: "USA", generation: "3G" },
    { year: 2009, event: "First commercial LTE network (TeliaSonera)", place: "Stockholm & Oslo", generation: "4G" },
    { year: 2016, event: "Reliance Jio launch makes mobile data mass-market", place: "India", generation: "4G" },
    { year: 2019, event: "First commercial 5G networks (April)", place: "South Korea & USA", generation: "5G" },
    { year: 2022, event: "5G launches in India (1 October)", place: "India", generation: "5G" },
    { year: 2023, event: "ITU-R adopts IMT-2030 framework (M.2160)", place: "Geneva, Switzerland", generation: "6G" },
    { year: 2023, event: "India releases Bharat 6G Vision", place: "India", generation: "6G" },
    { year: 2030, event: "6G commercial deployment expected (projection)", place: "Global", generation: "6G" }
];

const SOURCES = [
    { id: 1, text: "ITU-R — IMT-2000 / IMT-Advanced / IMT-2020 / IMT-2030", url: "https://www.itu.int" },
    { id: 2, text: "3GPP — Releases 8, 15, 20 and beyond", url: "https://www.3gpp.org" },
    { id: 3, text: "GSMA", url: "https://www.gsma.com" },
    { id: 4, text: "Ericsson Mobility Report", url: "https://www.ericsson.com" },
    { id: 5, text: "Department of Telecommunications, Govt. of India — Bharat 6G Vision", url: "https://dot.gov.in" },
    { id: 6, text: "Nokia Bell Labs — 6G research", url: "https://www.nokia.com" },
    { id: 7, text: "Motorola Solutions — DynaTAC 8000X history", url: "https://www.motorolasolutions.com" }
];

// Headline stats (all derived from the data above)
const STATS = {
    speedJump: "~8,300,000×",          // 2.4 kbps (1G) → 20 Gbps (5G IMT-2020 peak target)
    yearsFrom1Gto5G: 40,               // 1979 → 2019
    device5GTarget: "1,000,000 devices/km²",
    generations: 7                     // 5 established, 1 projection, 1 speculative
};

// Roster filter options (match GENERATIONS[].category)
const FILTERS = ["ALL", "ANALOG", "DIGITAL", "BROADBAND", "FUTURE"];