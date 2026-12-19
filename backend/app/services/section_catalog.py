"""One catalogue for the contributor forms, annual builder and print layouts."""

# The first field is the public credit. Additional fields are optional.
CLUB = {
    "Clubs & societies": ("event", "Club or society", "Coordinator", "Date", "Participants"),
    "Festivals & showcases": ("event", "Organising team", "Venue", "Date", "Attendance"),
    "Workshops & seminars": ("event", "Host", "Speaker", "Date", "Participants"),
    "Hackathons & contests": ("honours", "Team", "Competition", "Result", "Date"),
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
RESEARCH = {
    "Master’s research": ("research", "Scholar", "Supervisor", "Programme", "Milestone"),
    "Doctoral milestones": ("research", "Scholar", "Supervisor", "Milestone", "Date"),
    "Research & publications": ("research", "Authors", "Journal or conference", "DOI", "Year"),
    "Faculty research": ("research", "Investigators", "Lab", "Collaborators"),
    "Patents & inventions": ("research", "Inventors", "Application number", "Status"),
    "Research grants": ("research", "Investigators", "Funding agency", "Amount", "Duration"),
    "Lab highlights": ("research", "Lab", "Lead", "Research area"),
    "Conference presentations": ("research", "Presenter", "Conference", "Venue", "Date"),
    "Scholarships & fellowships": ("honours", "Recipient", "Sponsor", "Term"),
    "Startups": ("feature", "Founders", "Venture", "Incubator", "Stage"),
    "GSoC & open source": ("feature", "Contributor", "Organisation", "Mentor", "Year"),
    "Industry partnerships": ("research", "Partner", "Faculty lead", "Duration"),
    "Visiting scholars": ("feature", "Scholar", "Home institution", "Host lab"),
    "Books & chapters": ("research", "Authors", "Publisher", "ISBN"),
    "Distinguished lectures": ("event", "Speaker", "Affiliation", "Date"),
    "Teaching innovations": ("feature", "Instructor", "Course", "Outcome"),
    "Best thesis awards": ("honours", "Recipient", "Supervisor", "Awarding body"),
    "Higher studies": ("honours", "Student", "University", "Programme"),
    "Awards & distinctions": ("honours", "Recipient", "Awarding body", "Date"),
    "Certifications": ("honours", "Recipient", "Issuer", "Date"),
}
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
    "Cohort in numbers": ("charts",), "Faculty": ("directory",),
    "Academic honours": ("directory",), "Project showcase": ("showcase",),
    "Internships": ("showcase",), "Student directory": ("directory",),
}
CATALOG = {
    section: {"group": group, "layout": layout, "fields": fields}
    for group, entries in (("Club Coordinator", CLUB), ("Research Scholar", RESEARCH),
                           ("Editorial", EDITOR), ("Portfolio", AUTOMATIC))
    for section, (layout, *fields) in entries.items()
}
