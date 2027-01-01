/** The biblical universe, Genesis to Revelation. An entry marked "open" is built and has tests.
 *  Every other entry is a plan: a place in the story, its passage and what must be settled first. */
export type State = 'open' | 'next' | 'planned';
export interface Place {
  id: string; title: string; passage: string; state: State; route?: string;
  /** How much a scene could rest on what the text and archaeology tell us. */
  evidence: 'measured in the text' | 'known place' | 'debated place' | 'not a place we can locate' | 'vision';
  settle?: string;
}
export interface Period { id: string; name: string; books: string; places: Place[] }
export const periods: Period[] = [
  { id: 'beginnings', name: 'Beginnings', books: 'Genesis 1-11', places: [
    { id: 'creation', title: 'In the beginning', passage: 'Genesis 1:1–31', state: 'open', route: '/bible/genesis/1/1?mode=watch', evidence: 'not a place we can locate', settle: 'Artistic 3D reading, pending review' },
    { id: 'eden', title: 'The seventh day and Eden', passage: 'Genesis 2:1–25', state: 'next', evidence: 'not a place we can locate', settle: 'Modest, reverent portrayal' },
    { id: 'fall', title: 'The garden and the choice', passage: 'Genesis 3:1–24', state: 'planned', evidence: 'not a place we can locate' },
    { id: 'flood', title: 'Noah and the ark', passage: 'Genesis 6:9-9:17', state: 'planned', evidence: 'measured in the text', settle: 'The ark has measurements (Genesis 6:15); its shape does not' } ] },
  { id: 'patriarchs', name: 'The patriarchs', books: 'Genesis 12-50', places: [
    { id: 'abraham', title: 'Abraham at Mamre', passage: 'Genesis 18:1-15', state: 'planned', evidence: 'known place' },
    { id: 'joseph', title: 'Joseph in Egypt', passage: 'Genesis 41', state: 'planned', evidence: 'debated place', settle: 'Which period of Egypt to show' } ] },
  { id: 'exodus', name: 'Exodus and wilderness', books: 'Exodus to Deuteronomy', places: [
    { id: 'sea', title: 'The crossing of the sea', passage: 'Exodus 14', state: 'planned', evidence: 'debated place' },
    { id: 'manna', title: 'The Bread of the Morning', passage: 'Exodus 16', state: 'open', route: '/episodes/manna', evidence: 'debated place', settle: 'First version, not yet reviewed by a theologian' },
    { id: 'enough', title: 'The Morning They Said Enough', passage: 'Exodus 35:20-36:7', state: 'open', route: '/episodes/enough', evidence: 'debated place', settle: 'Built and playable, not yet reviewed by a theologian' },
    { id: 'tabernacle', title: 'The Tabernacle at Sinai', passage: 'Exodus 25-40', state: 'open', route: '/holy-land/tabernacle', evidence: 'measured in the text' } ] },
  { id: 'land', name: 'The land and the judges', books: 'Joshua to Ruth', places: [
    { id: 'jericho', title: 'Jericho', passage: 'Joshua 6', state: 'planned', evidence: 'known place', settle: 'Dating of the walls is debated' },
    { id: 'ruth', title: 'Ruth at the threshing floor', passage: 'Ruth 2-4', state: 'planned', evidence: 'known place' } ] },
  { id: 'kings', name: 'Kings and prophets', books: '1 Samuel to Malachi', places: [
    { id: 'temple', title: 'Solomon’s temple', passage: '1 Kings 6-8', state: 'planned', evidence: 'measured in the text', settle: 'Builds on the tabernacle, and has its own measurements' },
    { id: 'carmel', title: 'Elijah on Carmel', passage: '1 Kings 18', state: 'planned', evidence: 'known place' } ] },
  { id: 'exile', name: 'Exile and return', books: 'Ezra to Esther, Daniel', places: [
    { id: 'babylon', title: 'Daniel in Babylon', passage: 'Daniel 1-6', state: 'planned', evidence: 'known place' },
    { id: 'walls', title: 'Nehemiah’s walls', passage: 'Nehemiah 2-6', state: 'planned', evidence: 'known place' } ] },
  { id: 'gospels', name: 'The life of Jesus', books: 'Matthew to John', places: [
    { id: 'bethlehem', title: 'Bethlehem', passage: 'Luke 2:1-20', state: 'planned', evidence: 'known place' },
    { id: 'sermon', title: 'The Sermon on the Mount', passage: 'Matthew 5-7', state: 'planned', evidence: 'debated place', settle: 'Jesus shown with Scripture’s own words only, never an AI voice' },
    { id: 'gethsemane', title: 'Gethsemane', passage: 'Matthew 26:36-46', state: 'planned', evidence: 'known place' },
    { id: 'emmaus', title: 'The road to Emmaus', passage: 'Luke 24:13-35', state: 'planned', evidence: 'debated place' } ] },
  { id: 'church', name: 'The early church', books: 'Acts and the letters', places: [
    { id: 'pentecost', title: 'Pentecost', passage: 'Acts 2', state: 'planned', evidence: 'known place' },
    { id: 'athens', title: 'Paul in Athens', passage: 'Acts 17:16-34', state: 'planned', evidence: 'known place' } ] },
  { id: 'revelation', name: 'Revelation', books: 'Revelation', places: [
    { id: 'churches', title: 'The seven churches', passage: 'Revelation 2-3', state: 'planned', evidence: 'known place' },
    { id: 'newjerusalem', title: 'The new Jerusalem', passage: 'Revelation 21-22', state: 'planned', evidence: 'vision', settle: 'Show symbols as symbols, and name the main Christian readings' } ] },
];
