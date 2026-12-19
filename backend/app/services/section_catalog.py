"""One catalogue for the contributor forms, annual builder and print layouts."""

# The first field is the public credit. Additional fields are optional.
OPEN_SOURCE = {
    "GSoC & open source": ("feature", "Contributor", "Organisation", "Mentor", "Year"),
}

STARTUPS = {
    "Startups": ("feature", "Founders", "Venture", "Incubator", "Stage"),
    "Patents & inventions": ("research", "Inventors", "Application number", "Status"),
    "Industry partnerships": ("research", "Partner", "Faculty lead", "Duration"),
}

RESEARCH_WORK = {
    "Master’s research": ("research", "Scholar", "Supervisor", "Programme", "Milestone"),
    "Doctoral milestones": ("research", "Scholar", "Supervisor", "Milestone", "Date"),
    "Research & publications": ("research", "Authors", "Journal or conference", "DOI", "Year"),
    "Faculty research": ("research", "Investigators", "Lab", "Collaborators"),
    "Research grants": ("research", "Investigators", "Funding agency", "Amount", "Duration"),
    "Lab highlights": ("research", "Lab", "Lead", "Research area"),
    "Conference presentations": ("research", "Presenter", "Conference", "Venue", "Date"),
    "Visiting scholars": ("feature", "Scholar", "Home institution", "Host lab"),
    "Books & chapters": ("research", "Authors", "Publisher", "ISBN"),
    "Distinguished lectures": ("event", "Speaker", "Affiliation", "Date"),
    "Teaching innovations": ("feature", "Instructor", "Course", "Outcome"),
    "Best thesis awards": ("honours", "Recipient", "Supervisor", "Awarding body"),
}

AWARDS_ACADEMICS = {
    "Hackathons & contests": ("honours", "Team", "Competition", "Result", "Date"),
    "Scholarships & fellowships": ("honours", "Recipient", "Sponsor", "Term"),
    "Higher studies": ("honours", "Student", "University", "Programme"),
    "Awards & distinctions": ("honours", "Recipient", "Awarding body", "Date"),
    "Certifications": ("honours", "Recipient", "Issuer", "Date"),
}

EVENTS_CAMPUS = {
    "Clubs & societies": ("event", "Club or society", "Coordinator", "Date", "Participants"),
    "Festivals & showcases": ("event", "Organising team", "Venue", "Date", "Attendance"),
    "Workshops & seminars": ("event", "Host", "Speaker", "Date", "Participants"),
    "Arts & culture": ("event", "Artists or group", "Venue", "Date"),
    "Sports": ("honours", "Team or player", "Tournament", "Result"),
    "Community & leadership": ("event", "Organisers", "Partner", "People reached"),
    "Sustainability": ("event", "Team", "Location", "Outcome"),
    "Peer mentoring": ("event", "Mentors", "Cohort", "Sessions"),
    "Industry visits": ("event", "Organisers", "Host company", "Date"),
    "Student exchange": ("feature", "Participants", "Partner institute", "Term"),
    "Alumni": ("feature", "Alumnus or group", "Batch", "Current role"),
    "Student voices": ("feature", "Author", "Programme"),
    "Campus life": ("event", "Organisers", "Venue", "Date"),
    "Volunteer spotlight": ("honours", "Volunteer", "Organisation", "Contribution"),
    "Student council": ("feature", "Representatives", "Term", "Initiative"),
    "Inclusion & accessibility": ("event", "Team", "Partner", "Outcome"),
}

# Legacy unions preserved for submissions validation compatibility.
CLUB = {**EVENTS_CAMPUS, "Hackathons & contests": AWARDS_ACADEMICS["Hackathons & contests"]}
RESEARCH = {**RESEARCH_WORK, **STARTUPS, **OPEN_SOURCE, **{k: v for k, v in AWARDS_ACADEMICS.items() if k != "Hackathons & contests"}}

EDITOR = {
    "Editorial": ("feature", "Editorial team"),
    "Message from the head": ("feature", "Name and designation"),
    "Department milestones": ("event", "Department", "Date", "Milestone"),
    "Faculty appointments": ("honours", "Faculty member", "Designation", "Specialisation"),
    "Placements": ("feature", "Verified source", "Batch", "Offers"),
    "Upcoming events": ("event", "Organiser", "Date", "Venue"),
    "Editorial board": ("honours", "Member", "Role"),
    "Acknowledgements": ("feature", "Credit"),
}

AUTOMATIC = {
    "Cohort in numbers": ("charts",),
    "Faculty": ("directory",),
    "Academic honours": ("directory",),
    "Project showcase": ("showcase",),
    "Internships": ("showcase",),
    "Student directory": ("directory",),
}

CONTRIBUTOR_GROUPS = (
    ("Open Source & GSoC", OPEN_SOURCE),
    ("Startups & Innovation", STARTUPS),
    ("Research & Publications", RESEARCH_WORK),
    ("Awards & Academics", AWARDS_ACADEMICS),
    ("Events & Campus Life", EVENTS_CAMPUS),
)

CATALOG = {
    section: {"group": group, "layout": layout, "fields": fields}
    for group, entries in (*CONTRIBUTOR_GROUPS, ("Editorial", EDITOR), ("Portfolio", AUTOMATIC))
    for section, (layout, *fields) in entries.items()
}
