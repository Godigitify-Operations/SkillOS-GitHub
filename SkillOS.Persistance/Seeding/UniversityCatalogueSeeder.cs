using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using SkillOS.Domain.Courses;
using SkillOS.Domain.Enum;
using SkillOS.Domain.Universities;
using CourseDetail = SkillOS.Domain.Courses.Course;

namespace SkillOS.Persistance.Seeding;

public static class UniversityCatalogueSeeder
{
    private static readonly Guid IkgtpuUniversityId = Guid.Parse("9e1a6c20-4b7d-4e3a-9f12-100000000001");
    private static readonly Guid IkgtpuInstructorId = Guid.Parse("9e1a6c20-4b7d-4e3a-9f12-200000000001");

    public static async Task SeedAsync(
        ApplicationDbContext db,
        ILogger? logger = null,
        CancellationToken ct = default)
    {
        if (await db.Universities.AnyAsync(ct))
        {
            return;
        }

        var now = DateTime.UtcNow;

        var university = new University
        {
            Id = IkgtpuUniversityId,
            Name = "I.K. Gujral Punjab Technical University",
            Slug = "ik-gujral-punjab-technical-university",
            ShortDescription = "State technical university in Kapurthala, Punjab offering UG and PG engineering programmes.",
            WebsiteUrl = "https://ptu.ac.in",
            LogoUrl = "/courses/university-logo.png",
            City = "Kapurthala",
            Region = "Punjab",
            Country = Country.India,
            UniversityType = UniversityType.University,
            OwnershipType = OwnershipType.Public,
            FoundedYear = 1997,
            Status = UniversityStatus.Published,
            IsPublished = true,
            CreatedAt = now,
            IsActive = true,
            IsDeleted = false,
        };

        var fieldOfStudy = new FieldOfStudy
        {
            Name = "Computer Science & Engineering",
            Slug = "computer-science-and-engineering",
            DisplayOrder = 1,
            CreatedAt = now,
            IsActive = true,
            IsDeleted = false,
        };

        var programme = new Programme
        {
            University = university,
            Name = "B.Tech Computer Science and Engineering",
            Code = "B.Tech (CSE)",
            Slug = "btech-computer-science-and-engineering",
            EducationLevel = EducationLevel.UnderGraduate,
            FieldOfStudy = fieldOfStudy,
            DurationYears = 4.0m,
            ProgramMode = ProgrammeMode.FullTime,
            Currency = Currency.Inr,
            DegreeAwarded = "Bachelor of Technology (B.Tech)",
            Status = ProgrammeStatus.Active,
            CreatedAt = now,
            IsActive = true,
            IsDeleted = false,
        };

        var instructor = new Instructor
        {
            Id = IkgtpuInstructorId,
            Name = "IKGPTU Department of Academics",
            Title = "Faculty of Engineering & Technology",
            Bio = "Curriculum designed by the Department of Academics, I.K. Gujral Punjab Technical University, Kapurthala (Batch 2019 onwards).",
            IsVerified = true,
            ExperienceYears = "25+ yrs",
            TotalCourses = "16",
            TotalLearners = "10,000+",
            CreatedAt = now,
            IsActive = true,
            IsDeleted = false,
        };

        db.Universities.Add(university);
        db.FieldsOfStudy.Add(fieldOfStudy);
        db.UniversityFieldsOfStudy.Add(new UniversityFieldOfStudy
        {
            University = university,
            FieldOfStudy = fieldOfStudy,
            CreatedAt = now,
            IsActive = true,
            IsDeleted = false,
        });
        db.Programmes.Add(programme);
        db.Instructors.Add(instructor);

        var specs = GetIkgtpuBtechCseSpecs();
        foreach (var spec in specs)
        {
            var course = new CourseDetail
            {
                Id = Guid.NewGuid(),
                Title = spec.Title,
                Slug = spec.Slug,
                Subtitle = spec.Subtitle,
                Language = CourseLanguage.English,
                Category = spec.Category,
                DifficultyLevel = CourseDifficulty.Beginner,
                BadgeText = spec.Classification,
                DurationWeeks = 16,
                TotalHours = spec.TotalHours,
                TotalModules = spec.Units.Length,
                BasePrice = 0,
                DiscountedPrice = 0,
                AverageRating = 4.7m,
                TotalRatings = 120,
                TotalLearners = 1500,
                IsPublished = true,
                Instructor = instructor,
                CreatedAt = now,
                IsActive = true,
                IsDeleted = false,
            };

            for (var i = 0; i < spec.Outcomes.Length; i++)
            {
                course.Highlights.Add(new CourseHighlight
                {
                    Id = Guid.NewGuid(),
                    Type = HighlightType.WhatYouWillLearn,
                    Title = $"Course Outcome {i + 1}",
                    Description = spec.Outcomes[i],
                    OrderIndex = i + 1,
                    CreatedAt = now,
                    IsActive = true,
                    IsDeleted = false,
                });
            }

            for (var mIdx = 0; mIdx < spec.Units.Length; mIdx++)
            {
                var unit = spec.Units[mIdx];
                var module = new CourseCurriculumModule
                {
                    Id = Guid.NewGuid(),
                    Title = unit.Title,
                    LessonCountSummary = $"{unit.Topics.Length} topics",
                    OrderIndex = mIdx + 1,
                    CreatedAt = now,
                    IsActive = true,
                    IsDeleted = false,
                };

                for (var lIdx = 0; lIdx < unit.Topics.Length; lIdx++)
                {
                    module.Lessons.Add(new CourseCurriculumLesson
                    {
                        Id = Guid.NewGuid(),
                        LessonNumber = $"{mIdx + 1}.{lIdx + 1}",
                        Title = unit.Topics[lIdx],
                        LessonType = spec.IsLab ? LessonType.CodingLab : LessonType.Article,
                        DurationFormatted = "45 min",
                        IsFreePreview = mIdx == 0 && lIdx == 0,
                        OrderIndex = lIdx + 1,
                        CreatedAt = now,
                        IsActive = true,
                        IsDeleted = false,
                    });
                }

                course.Modules.Add(module);
            }

            db.CourseDetails.Add(course);
            db.ProgrammeCourses.Add(new ProgrammeCourse
            {
                Id = Guid.NewGuid(),
                Programme = programme,
                Course = course,
                Semester = spec.Semester,
                CourseCode = spec.Code,
                CourseClassification = spec.Classification,
                Credits = spec.Credits,
                DisplayOrder = spec.Order,
                CreatedAt = now,
                IsActive = true,
                IsDeleted = false,
            });
        }

        await db.SaveChangesAsync(ct);
        logger?.LogInformation("Seeded IKGPTU B.Tech CSE catalogue ({Count} courses across Semesters 1-2).", specs.Count);
    }

    private sealed record UnitSpec(string Title, string[] Topics);

    private sealed record CourseSpec(
        int Semester,
        int Order,
        string Code,
        string Title,
        string Slug,
        string Subtitle,
        string? Classification,
        decimal? Credits,
        int TotalHours,
        bool IsLab,
        CourseCategory Category,
        string[] Outcomes,
        UnitSpec[] Units);

    private static List<CourseSpec> GetIkgtpuBtechCseSpecs() =>
    [
        // First Semester
        new(1, 1, "BTPH104-18", "Semiconductor Physics", "ikgptu-btph104-18-semiconductor-physics",
            "Formal structure of semiconductor physics, band theory, light-semiconductor interaction, and measurement techniques.",
            "Basic Science Course", 4.0m, 40, false, CourseCategory.SystemDesign,
            [
                "Understand fundamental principles and properties of electronic materials and semiconductors.",
                "Describe the interaction of light with semiconductors in terms of Fermi's golden rule.",
                "Understand design, fabrication, and characterization techniques of engineered semiconductor materials."
            ],
            [
                new("Unit 1: Electronic Materials", ["Free electron theory of metals & density of states", "Bloch's theorem, Kronig-Penny model & E-k diagrams", "Metals, semiconductors, insulators & Fermi level"]),
                new("Unit 2: Semiconductors", ["Intrinsic and extrinsic semiconductors", "Carrier generation, recombination, diffusion & drift", "p-n junction & metal-semiconductor junctions (Ohmic and Schottky)"]),
                new("Unit 3: Light-Semiconductor Interaction", ["Optical transitions, Einstein coefficients & population inversion", "Semiconductor lasers, Fermi's golden rule & photovoltaic effect"]),
                new("Unit 4: Measurement Techniques", ["Four-point probe and van der Pauw method", "Hot-point probe, C-V measurements & diode I-V characteristics"])
            ]),
        new(1, 2, "BTPH114-18", "Semiconductor Physics (Lab)", "ikgptu-btph114-18-semiconductor-physics-lab",
            "Hands-on experiments and virtual labs on PN junction diodes, Hall effect, four-probe resistivity, and laser diffraction.",
            "Basic Science Course", 1.5m, 30, true, CourseCategory.SystemDesign,
            [
                "Verify theoretical semiconductor physics concepts through lab measurements.",
                "Estimate experimental uncertainties and draw conclusions from data."
            ],
            [
                new("Section A: Core Physics Experiments", ["PN junction Diode & Zener diode characteristics", "Four-probe resistivity & semiconductor band gap", "Hall effect & B-H curve using CRO"]),
                new("Section B: Virtual Lab", ["Static I-V characteristics & thermistor resistance", "Magnetic hysteresis loop tracer & combinational logic gates"])
            ]),
        new(1, 3, "BTAM104-18", "Math-1 (Calculus & Linear Algebra)", "ikgptu-btam104-18-math-1",
            "Differential and integral calculus, matrix algebra, vector spaces, linear transformations, and eigenvalues.",
            "Basic Science Course", 4.0m, 50, false, CourseCategory.DataScience,
            [
                "Apply differential and integral calculus to curvature, improper integrals, and Beta/Gamma functions.",
                "Use matrices, linear transformations, eigenvalues, and diagonalization."
            ],
            [
                new("Unit I: Calculus", ["Rolle's, Mean value, Taylor's & Maclaurin theorems", "Definite/improper integrals, Beta & Gamma functions"]),
                new("Unit II: Matrix Algebra", ["Linear systems, rank, determinants & Cramer's rule", "Gauss elimination and Gauss-Jordan elimination"]),
                new("Unit III: Linear Algebra", ["Vector spaces, basis, dimension & linear transformations", "Rank-nullity theorem & matrix representation"]),
                new("Unit IV: Eigenvalues & Diagonalization", ["Eigenvalues, eigenvectors & orthogonal matrices", "Similar matrices and diagonalization"])
            ]),
        new(1, 4, "BTEE101-18", "Basic Electrical Engineering", "ikgptu-btee101-18-basic-electrical-engineering",
            "DC and AC circuits, transformers, electrical machines, power converters, and low-voltage electrical installations.",
            "Engineering Science Course", 4.0m, 42, false, CourseCategory.SystemDesign,
            [
                "Analyze basic DC and AC electric and magnetic circuits.",
                "Understand working principles of transformers, electrical machines, and power converters.",
                "Identify components of low-voltage electrical installations."
            ],
            [
                new("Module 1: DC Circuits", ["Kirchhoff's laws, Superposition, Thevenin & Norton theorems", "First-order RL and RC transient analysis"]),
                new("Module 2: AC Circuits", ["Phasor representation, RLC series/parallel & resonance", "Three-phase balanced star and delta connections"]),
                new("Module 3: Transformers", ["BH characteristics, equivalent circuit, losses & efficiency"]),
                new("Module 4: Electrical Machines", ["Three-phase induction motors, DC motors & synchronous generators"]),
                new("Module 5: Power Converters", ["DC-DC buck/boost converters & voltage source inverters"]),
                new("Module 6: Electrical Installations", ["LT switchgear (SFU, MCB, ELCB, MCCB), earthing & battery backup"])
            ]),
        new(1, 5, "BTEE102-18", "Basic Electrical Engineering (Lab)", "ikgptu-btee102-18-basic-electrical-engineering-lab",
            "Laboratory demonstrations and experiments on R-L-C circuits, transformers, DC/induction machines, and converters.",
            "Engineering Science Course", 1.0m, 20, true, CourseCategory.SystemDesign,
            [
                "Use common electrical measuring instruments safely.",
                "Verify basic characteristics of transformers, motors, and power electronic converters."
            ],
            [
                new("Lab Experiments", ["Ohm's Law, Kirchhoff's Laws & R-L-C resonance", "Open- and short-circuit tests on single-phase transformer", "DC & three-phase induction motor torque-speed characteristics"])
            ]),
        new(1, 6, "BTME101-18", "Engineering Graphics & Design", "ikgptu-btme101-18-engineering-graphics-and-design",
            "Traditional engineering drawing, orthographic & isometric projections, and CAD/BIM computer graphics.",
            "Engineering Science Course", 3.0m, 45, true, CourseCategory.SystemDesign,
            [
                "Create orthographic, sectional, and isometric engineering drawings.",
                "Use modern CAD software for 2D drafting, 3D solid modeling, and annotation."
            ],
            [
                new("Modules 1-5: Engineering Drawing & Projections", ["Scales, conic sections & orthographic projections", "Projections of solids, sectional views & isometric projections"]),
                new("Modules 6-9: CAD & Computer Graphics", ["CAD software, layers, dimensioning & annotations", "Team design project & Building Information Modelling (BIM)"])
            ]),
        new(1, 7, "BMPD101-18", "Mentoring and Professional Development", "ikgptu-bmpd101-18-mentoring-and-professional-development",
            "Non-credit mentoring and professional development sessions for first-semester engineering students.",
            "Mandatory Non-Credit", null, 20, false, CourseCategory.FullStackDevelopment,
            [
                "Develop communication, teamwork, and professional habits."
            ],
            [
                new("Mentoring Sessions", ["Academic orientation & study skills", "Professional ethics & team collaboration"])
            ]),

        // Second Semester
        new(2, 1, "BTCH101-18", "Chemistry-I", "ikgptu-btch101-18-chemistry-1",
            "Atomic and molecular structure, spectroscopy, chemical equilibria, periodic properties, stereochemistry, and organic reactions.",
            "Basic Science Course", 4.0m, 42, false, CourseCategory.DataScience,
            [
                "Analyse microscopic chemistry in terms of atomic and molecular orbitals.",
                "Rationalise bulk properties using thermodynamics and periodic trends."
            ],
            [
                new("Units 1-3: Quantum, Spectroscopy & Intermolecular Forces", ["Schrodinger equation, MO theory & crystal field theory", "Electronic, vibrational, rotational & NMR spectroscopy"]),
                new("Units 4-7: Equilibria, Periodicity & Organic Synthesis", ["Free energy, Nernst equation, Ellingham diagrams & corrosion", "Periodic properties, stereochemistry & drug molecule synthesis"])
            ]),
        new(2, 2, "BTCH102-18", "Chemistry-I (Lab)", "ikgptu-btch102-18-chemistry-1-lab",
            "Quantitative chemistry experiments covering surface tension, chromatography, potentiometry, and synthesis.",
            "Basic Science Course", 1.5m, 30, true, CourseCategory.DataScience,
            [
                "Estimate reaction rate constants and measure molecular properties.",
                "Synthesize a small drug molecule and analyse a salt sample."
            ],
            [
                new("Laboratory Experiments", ["Surface tension, viscosity & Thin Layer Chromatography", "Potentiometry, ion exchange & chemical oscillations"])
            ]),
        new(2, 3, "BTA204-18", "Maths-II (Probability & Statistics)", "ikgptu-bta204-18-maths-2-probability-statistics",
            "Probability theory, discrete and continuous distributions, curve fitting, and statistical tests of significance.",
            "Basic Science Course", 4.0m, 50, false, CourseCategory.DataScience,
            [
                "Model discrete and continuous random variables and probability distributions.",
                "Apply correlation, regression, and hypothesis testing (Chi-square, large/small sample tests)."
            ],
            [
                new("Unit I: Probability & Random Variables", ["Moments, skewness, kurtosis, conditional probability & expectation"]),
                new("Unit II: Discrete & Normal Distributions", ["Binomial, Poisson, Normal distributions & rank correlation"]),
                new("Unit III: Continuous Distributions & Curve Fitting", ["Normal/exponential densities & least-squares curve fitting"]),
                new("Unit IV: Tests of Significance", ["Large-sample tests, t-test, F-test & Chi-square test"])
            ]),
        new(2, 4, "BTPS101-18", "Programming for Problem Solving", "ikgptu-btps101-18-programming-for-problem-solving",
            "Foundations of algorithms, C programming, control flow, arrays, sorting, functions, recursion, structures, and pointers.",
            "Engineering Science Course", 3.0m, 40, false, CourseCategory.FullStackDevelopment,
            [
                "Formulate algorithms and translate them into C programs.",
                "Implement branching, loops, arrays, functions, recursion, structures, and pointers."
            ],
            [
                new("Units 1-3: Basics, Control Flow & Arrays", ["Computer components, flowcharts, variables & compilation", "Conditionals, loops, 1-D/2-D arrays & strings"]),
                new("Units 4-6: Algorithms, Functions & Recursion", ["Searching & sorting (Bubble, Insertion, Selection)", "Functions, call by value/reference & recursion (Quick/Merge sort)"]),
                new("Units 7-9: Structures, Pointers & File Handling", ["Structures, arrays of structures & pointers", "Self-referential structures & basic file handling"])
            ]),
        new(2, 5, "BTPS102-18", "Programming for Problem Solving (Lab)", "ikgptu-btps102-18-programming-for-problem-solving-lab",
            "12 hands-on C programming labs covering expressions, loops, arrays, matrices, numerical methods, recursion, and files.",
            "Engineering Science Course", 2.0m, 40, true, CourseCategory.FullStackDevelopment,
            [
                "Write, compile, and debug C programs for algorithmic and numerical problems.",
                "Work with pointers, dynamic memory, structures, and text files."
            ],
            [
                new("Labs 1-6: Core C Programming", ["Programming environment, arithmetic expressions & if-then-else", "Loops, 1D arrays, 2D matrices & strings"]),
                new("Labs 7-12: Functions, Recursion & Files", ["Functions, numerical methods & recursive functions", "Pointers, structures, dynamic memory & file operations"])
            ]),
        new(2, 6, "BTMP101-18", "Workshop / Manufacturing Practices", "ikgptu-btmp101-18-workshop-manufacturing-practices",
            "Manufacturing methods (casting, forming, machining, CNC, additive manufacturing) and hands-on workshop practice.",
            "Engineering Science Course", 3.0m, 50, true, CourseCategory.SystemDesign,
            [
                "Understand industrial manufacturing processes and tolerances.",
                "Fabricate simple components across machine, fitting, carpentry, welding, and electrical shops."
            ],
            [
                new("Theory: Manufacturing Methods", ["Casting, forming, machining, joining & CNC/additive manufacturing", "Fitting, carpentry, plastic moulding & welding"]),
                new("Workshop Practice", ["Machine shop, fitting shop & carpentry", "Electrical, welding, casting, smithy & glass cutting"])
            ]),
        new(2, 7, "BTHU101-18", "English", "ikgptu-bthu101-18-english",
            "Vocabulary building, grammar & error identification, mechanics of writing, and technical/business communication.",
            "Humanities and Social Sciences", 2.0m, 24, false, CourseCategory.FullStackDevelopment,
            [
                "Write clear, coherent technical and business documents.",
                "Identify and correct common grammatical and stylistic errors."
            ],
            [
                new("Unit 1-2: Vocabulary & Common Errors", ["Word formation, prefixes/suffixes, sentence structures & coherence", "Subject-verb agreement, modifiers, articles & prepositions"]),
                new("Unit 3-4: Mechanics & Writing Practices", ["Introductions, conclusions, describing & classifying", "Comprehension, precis, essays, business emails & resumes"])
            ]),
        new(2, 8, "1BTHU102-18", "English (Lab)", "ikgptu-1bthu102-18-english-lab",
            "Interactive language lab sessions on listening comprehension, group discussions, interviews, and formal presentations.",
            "Humanities and Social Sciences", 1.0m, 20, true, CourseCategory.FullStackDevelopment,
            [
                "Improve listening comprehension, pronunciation, and workplace oral communication."
            ],
            [
                new("Language Lab Sessions", ["Listening comprehension, self-introduction & group discussions", "Workplace communication, interviews & formal presentations"])
            ]),
        new(2, 9, "BMPD201-18", "Mentoring and Professional Development", "ikgptu-bmpd201-18-mentoring-and-professional-development",
            "Non-credit mentoring and professional development sessions for second-semester engineering students.",
            "Mandatory Non-Credit", null, 20, false, CourseCategory.FullStackDevelopment,
            [
                "Strengthen career readiness, mentoring engagement, and soft skills."
            ],
            [
                new("Mentoring Sessions", ["Goal setting & academic progress review", "Communication & career awareness"])
            ]),
    ];
}

