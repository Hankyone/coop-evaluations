COMPETENCIES = [
    ('learn_duties', 'Learn job duties and work processes', 'Expand and Transfer Expertise'),
    ('use_information', 'Locate, evaluate, and use information effectively', 'Expand and Transfer Expertise'),
    ('reasoned_conclusions', 'Draw reasoned conclusions from multiple sources', 'Expand and Transfer Expertise'),
    ('technical_skills', 'Learn and employ technical skills necessary for the role', 'Expand and Transfer Expertise'),
    ('apply_prior_knowledge', 'Apply skills and prior knowledge from academics or previous work', 'Expand and Transfer Expertise'),
    ('quality_work', 'Deliver quality work', 'Design and Deliver Solutions'),
    ('deadlines_pressure', 'Meet deadlines and cope with workplace pressures', 'Design and Deliver Solutions'),
    ('problem_solving', 'Analyze problems and evaluate alternative solutions', 'Design and Deliver Solutions'),
    ('curiosity', 'Engage with curiosity and ask useful questions', 'Design and Deliver Solutions'),
    ('improvement', 'Identify improvement opportunities within the team or organization', 'Design and Deliver Solutions'),
    ('adaptability', 'Adapt to changing priorities and circumstances', 'Develop Self'),
    ('limits', 'Recognize limits of knowledge, skills, and abilities', 'Develop Self'),
    ('feedback', 'Respond well to direction and incorporate feedback', 'Develop Self'),
    ('new_tasks', 'Seek new tasks and responsibilities', 'Develop Self'),
    ('learning', 'Seek opportunities to learn', 'Develop Self'),
    ('writing', 'Write clearly and effectively', 'Build Relationships'),
    ('speaking', 'Orally convey ideas and information clearly and effectively', 'Build Relationships'),
    ('collaboration', 'Collaborate well with others', 'Build Relationships'),
    ('ethical_conduct', 'Demonstrate ethical conduct in the workplace', 'Build Relationships'),
    ('sensitivity', 'Show understanding and sensitivity to others in the workplace', 'Build Relationships'),
]

COMPETENCY_BY_KEY = {key: {'label': label, 'group': group} for key, label, group in COMPETENCIES}

FUTURE_READY_AREAS = [
    'Discipline and context specific skills',
    'Information and data literacy',
    'Technological agility',
    'Self-management',
    'Self-assessment',
    'Lifelong learning and career development',
    'Communication',
    'Collaboration',
    'Intercultural effectiveness',
    'Innovation mindset',
    'Critical thinking',
    'Implementation',
    'Other',
]

RATING_CHOICES = [
    ('', 'Not rated'),
    ('not_observed', 'Not observed'),
    ('1', '1 - Poor'),
    ('2', '2 - Developing'),
    ('3', '3 - Good'),
    ('4', '4 - Strong'),
]
