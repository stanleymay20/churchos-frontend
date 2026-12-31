// Explicitly attributed study notes, never words assigned to a biblical person.
// Check every reference in the same edition as the current scene.
export const studies = [
  {
    title: 'When prayer feels unanswered', match: /\b(unanswered|god is silent|god hear\w* me|doesnt god answer|didnt god answer|god not answer|god answering|not answering|doesnt god hear|god isnt answering|god not listening|god silent|silent when i pray|god abandoned|god forgotten|god forsaken)\b/,
    note: 'Psalm 13 opens with the fear of being forgotten. The writer speaks that fear to God and later expresses trust. The psalm makes room for both. It does not reveal why a particular request remains unanswered.',
    refs: ['Psalms 13:1-6','Romans 8:26'],
    deeper: 'Romans describes help precisely when people do not know what to pray. Difficulty finding words does not establish that someone has failed spiritually.'
  },
  {
    title: 'The death and resurrection of Jesus', match: /\b(resurrect\w*|crucifi\w*|cross of christ|jesus (die|rise|died)|christ (die|rise|died)|jesus rose)\b/,
    note: 'Paul presents Christ’s death for sins, burial and resurrection as central to the gospel. Romans describes Christ’s death as an expression of God’s love.',
    refs: ['1 Corinthians 15:3-8','Romans 5:8'],
    deeper: 'Paul argues that without the resurrection the message and faith would be empty. It is central to his account of Christian hope.',
    extra: ['1 Corinthians 15:14-17']
  },
  {
    title: 'Grief and loss', match: /\b(grief|griev\w*|bereave\w*|mourning|died|passed away|lost my (mother|father|friend|child|wife|husband)|heartbroken)\b/,
    note: 'At Lazarus’s tomb, Jesus wept. Paul asks believers to weep alongside those who weep. Grief and faith can coexist.',
    refs: ['John 11:32-36','Romans 12:15','Psalms 34:18'],
    deeper: 'The people around Jesus saw his tears as an expression of love. These passages give a grieving person room to mourn without setting a deadline for recovery.'
  },
  {
    title: 'Fear and worry', match: /\b(afraid|fear\w*|anxi\w*|worr\w*|scared|stress\w*|overwhelmed)\b/,
    note: 'Psalm 56 names fear before speaking of trust. Philippians invites people to bring specific concerns to God in prayer. Neither passage makes fear proof of spiritual failure.',
    refs: ['Psalms 56:3-4','Philippians 4:6-7','1 Peter 5:7'],
    deeper: 'The reason given in 1 Peter is God’s care. These texts invite honesty about worries and offer no timetable for a particular problem to disappear.'
  },
  {
    title: 'Faith and doubt', match: /\b(doubt\w*|unbelief|struggl\w* to believe|weak faith|losing (my )?faith|lack of faith)\b/,
    note: 'In Mark, a father expresses faith and asks for help with his unbelief in the same conversation. John describes Thomas bringing his doubts into an encounter with Jesus.',
    refs: ['Mark 9:23-24','John 20:24-29'],
    deeper: 'The father’s request shows that someone can bring uncertainty into prayer. A particular outcome in this account is no guarantee of the same outcome in another life.'
  },
  {
    title: 'Confession and grace', match: /\b(repent\w*|confess\w*|sinned|guilt\w*|ashamed|condemn\w*|my sins?|god forgive\w* me)\b/,
    note: 'First John holds honesty about sin together with forgiveness. Romans describes freedom from condemnation in Christ. Neither gives a character authority to judge your standing before God.',
    refs: ['1 John 1:8-9','Romans 8:1'],
    deeper: 'The passage asks for truthful acknowledgement of wrongdoing. Forgiveness does not make the harm done to another person insignificant.'
  },
  {
    title: 'Forgiving someone who hurt you', match: /\b(forgiv\w*|unforgiveness|reconcil\w*|betray\w*|grudges?|someone hurts? me|hurt me|hurt by)\b/,
    note: 'Ephesians grounds forgiveness in the kindness God has shown. Romans acknowledges limits to making peace. Forgiving someone and deciding whether it is safe to trust them again are separate questions.',
    refs: ['Ephesians 4:31-32','Romans 12:17-19'],
    deeper: 'Paul asks people to give up revenge while recognising that peace depends on more than one person. These verses do not require anyone to pretend the harm never happened.'
  },
  {
    title: 'Divorce and differing readings', match: /\b(divorce\w*|remarr\w*)\b/,
    note: 'Matthew records Jesus discussing divorce and the purpose of marriage. Paul also addresses abandonment. Christians differ on how these passages apply to divorce and remarriage. They cannot settle a person’s circumstances here.',
    refs: ['Matthew 19:3-9','1 Corinthians 7:12-15'],
    deeper: 'Notice the different questions being addressed. Matthew describes a debate about grounds for divorce. Paul speaks about a mixed-faith marriage and a spouse who leaves.'
  },
  {
    title: 'Love and marriage', match: /\b(marriage|marry|married|spouse|husband|wife|dating|relationships?|boyfriend|girlfriend)\b/,
    note: 'Genesis describes a deep bond. Paul describes love as patient and kind, without insistence on its own way. These are principles for examining conduct. They cannot decide a particular relationship for you.',
    refs: ['Genesis 2:24','1 Corinthians 13:4-7','Colossians 3:19'],
    deeper: 'First Corinthians addresses a church community. Applying its description of love to a marriage is a reflection. It is never permission to force another person or excuse mistreatment.'
  },
  {
    title: 'Anger and conflict', match: /\b(angry|anger|temper|argu\w*|quarrel\w*|conflict\w*|revenge|retaliat\w*)\b/,
    note: 'James connects listening with restraint in speech. Ephesians distinguishes feeling anger from acting sinfully on it. Romans warns against revenge.',
    refs: ['James 1:19-20','Ephesians 4:26-27','Romans 12:17-19'],
    deeper: 'James asks what human anger actually produces. A useful question is whether the next words would help establish truth or simply return the hurt.'
  },
  {
    title: 'Loneliness and friendship', match: /\b(lonely|loneliness|alone|isolated|friendship|friends?)\b/,
    note: 'Proverbs describes friendship through loyalty in hard times. In Galatians, carrying one another’s burdens is a responsibility shared by the community.',
    refs: ['Proverbs 17:17','Galatians 6:2','Hebrews 10:24-25'],
    deeper: 'Hebrews gives a reason for gathering. People can encourage one another and consider what would help others practise love.'
  },
  {
    title: 'Wisdom in decisions', match: /\b(decid\w*|decision\w*|wisdom|discern\w*|choices?|guidance|career|purpose in life|gods will)\b/,
    note: 'James describes asking God for wisdom. Proverbs values counsel from others. These passages do not identify a particular job, partner or opportunity as God’s choice for a person.',
    refs: ['James 1:5','Proverbs 15:22'],
    deeper: 'Prayer and listening to counsel can work together. Neither verse turns an attractive opportunity into proof of a divine instruction.'
  },
  {
    title: 'Faith and money', match: /\b(money|wealth\w*|rich|greed\w*|finance\w*|debts?|poverty|poor|prosperity)\b/,
    note: 'First Timothy warns about love of money and the uncertainty of riches. It asks those who have resources to be generous. Wealth is no measure of a person’s faith.',
    refs: ['1 Timothy 6:9-10','1 Timothy 6:17-19','Proverbs 19:17'],
    deeper: 'The warning concerns where people put their hope and how they treat others. It makes no promise of a financial return.'
  },
  {
    title: 'Giving and tithes', match: /\b(tith\w*|giving (money|to|away|generously)|donat\w*|offerings?|generosity)\b/,
    note: 'Paul urges willing generosity in a collection for others. Christians disagree about applying Israel’s tithing rules to the church. This passage gives no basis for pressuring someone to donate.',
    refs: ['2 Corinthians 9:6-8','Deuteronomy 14:28-29'],
    deeper: 'Deuteronomy describes provision for particular people, including widows, orphans and foreigners. Paul asks each giver to decide freely.'
  },
  {
    title: 'Work and fair treatment', match: /\b(wages?|workplace|my job|a job|at work|employment|employer|employee|business|salary|work ethic|unfairly)\b/,
    note: 'Proverbs condemns dishonest measures. James condemns withholding wages. Biblical teaching about work concerns people who hold power over others as well as those doing the work.',
    refs: ['Proverbs 11:1','James 5:4'],
    deeper: 'James places the workers’ cries at the centre of the passage. Personal diligence cannot excuse an employer’s dishonesty.'
  },
  {
    title: 'Justice and the vulnerable', match: /\b(justice|injustice|racism|discrimination|oppression|oppressed|orphans?|widows?)\b/,
    note: 'Micah links justice, mercy and humility. Isaiah makes the call concrete by naming people who need protection and advocacy.',
    refs: ['Micah 6:8','Isaiah 1:17'],
    deeper: 'Isaiah’s examples concern people with little power. A question to ask is whose harm has been overlooked and whose voice has gone unheard.'
  },
  {
    title: 'Pain and suffering', match: /\b(suffer\w*|sickness|disease|illness|pain|bad things|punishing me|punished me|allow evil|god allow\w* (this|evil))\b/,
    note: 'In John 9, Jesus rejects an attempt to blame a man’s blindness on his sin or his parents’ sin. Psalm 13 makes space for painful questions. These passages do not disclose the reason for an individual tragedy.',
    refs: ['John 9:1-3','Psalms 13:1-6'],
    deeper: 'John records a particular encounter. Turning it into a universal explanation for every illness would go further than the text.'
  },
  {
    title: 'Prayer', match: /\b(pray\w*|talk to god|speak to god)\b/,
    note: 'Jesus teaches his disciples to pray without performing for others. The prayer includes God’s purposes, daily needs, forgiveness and deliverance.',
    refs: ['Matthew 6:5-13','Romans 8:26'],
    deeper: 'Romans acknowledges that people sometimes cannot find the words. Prayer is not measured by the number or eloquence of words.'
  },
  {
    title: 'Love of enemies', match: /\b(enem\w*|hate me|hate my|hate them|persecut\w*)\b/,
    note: 'Jesus teaches love for enemies and prayer for persecutors. Romans rejects revenge while recognising that peace depends on more than one person.',
    refs: ['Matthew 5:43-45','Romans 12:17-19'],
    deeper: 'Love does not make wrongdoing acceptable or require unsafe contact. The instruction concerns the response to hostility.'
  },
  {
    title: 'Love in practice', match: /\b(love|loving|kindness|compassion|neighbou?r)\b/,
    note: 'Jesus connects loving God with loving one’s neighbour. Paul describes love through patience, kindness and a refusal to celebrate wrongdoing.',
    refs: ['Matthew 22:37-40','1 Corinthians 13:4-7'],
    deeper: 'In the story of the Samaritan the neighbour is identified by the mercy he showed. Love becomes visible in what he did for another person.',
    extra: ['Luke 10:33-37']
  },
  {
    title: 'Truth and speech', match: /\b(lie|lies|lying|dishonest\w*|honest\w*|gossip\w*|slander\w*|truthfulness)\b/,
    note: 'Proverbs values truthful dealing. Ephesians asks people to put away falsehood and speak in a way that builds others up.',
    refs: ['Proverbs 12:22','Ephesians 4:25','Ephesians 4:29'],
    deeper: 'Truthfulness and care both matter. The effect of words on the hearer is explicitly part of the teaching.'
  },
  {
    title: 'Temptation', match: /\b(temptation\w*|tempted|tempting|lust\w*|adultery|pornography|sexual immorality)\b/,
    note: 'Hebrews describes Jesus experiencing temptation without sin. Paul describes a way to endure temptation. The presence of temptation alone does not establish that someone has acted on it.',
    refs: ['Hebrews 4:15-16','1 Corinthians 10:13'],
    deeper: 'Hebrews places the invitation to seek mercy and help alongside the description of temptation. Shame is not the conclusion of the passage.'
  },
  {
    title: 'Grace, faith and works', match: /\b(salvation|saved|grace|faith|good works|eternal life|born again|go to heaven)\b/,
    note: 'Ephesians describes salvation as God’s gift through faith and goes on to speak of good works. James questions a profession of faith that leaves a neighbour without food or clothing.',
    refs: ['Ephesians 2:8-10','James 2:14-17'],
    deeper: 'Read Ephesians 2:10 with the two verses before it. The passage gives good works an important place without making them a reason to boast.'
  },
];
