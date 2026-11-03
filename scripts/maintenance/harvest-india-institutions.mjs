import { writeFileSync, readFileSync, existsSync } from "fs";
import { join } from "path";

const DATA_DIR = join(process.cwd(), "SkillOS.Persistance", "Seeding", "Data");
const OUTPUT_FILE = join(DATA_DIR, "institutions.json");

// Tier 1 & Tier 2 Curated Indian Institutes with rich acronyms & aliases
const PREMIER_INDIAN_INSTITUTES = [
  // IITs
  { name: "Indian Institute of Technology Delhi", shortName: "IIT Delhi", code: "IITD", state: "Delhi", country: "India", aliases: ["IITD", "IIT Delhi", "Hauz Khas"] },
  { name: "Indian Institute of Technology Bombay", shortName: "IIT Bombay", code: "IITB", state: "Maharashtra", country: "India", aliases: ["IITB", "IIT Bombay", "Powai"] },
  { name: "Indian Institute of Technology Madras", shortName: "IIT Madras", code: "IITM", state: "Tamil Nadu", country: "India", aliases: ["IITM", "IIT Madras", "Chennai"] },
  { name: "Indian Institute of Technology Kanpur", shortName: "IIT Kanpur", code: "IITK", state: "Uttar Pradesh", country: "India", aliases: ["IITK", "IIT Kanpur"] },
  { name: "Indian Institute of Technology Kharagpur", shortName: "IIT Kharagpur", code: "IITKGP", state: "West Bengal", country: "India", aliases: ["IITKGP", "IIT Kharagpur"] },
  { name: "Indian Institute of Technology Roorkee", shortName: "IIT Roorkee", code: "IITR", state: "Uttarakhand", country: "India", aliases: ["IITR", "IIT Roorkee"] },
  { name: "Indian Institute of Technology Guwahati", shortName: "IIT Guwahati", code: "IITG", state: "Assam", country: "India", aliases: ["IITG", "IIT Guwahati"] },
  { name: "Indian Institute of Technology Hyderabad", shortName: "IIT Hyderabad", code: "IITH", state: "Telangana", country: "India", aliases: ["IITH", "IIT Hyderabad", "Kandi"] },
  { name: "Indian Institute of Technology (BHU) Varanasi", shortName: "IIT BHU", code: "IITBHU", state: "Uttar Pradesh", country: "India", aliases: ["IIT BHU", "BHU Varanasi"] },
  { name: "Indian Institute of Technology Indore", shortName: "IIT Indore", code: "IITI", state: "Madhya Pradesh", country: "India", aliases: ["IITI", "IIT Indore"] },
  { name: "Indian Institute of Technology Gandhinagar", shortName: "IIT Gandhinagar", code: "IITGN", state: "Gujarat", country: "India", aliases: ["IITGN", "IIT Gandhinagar"] },
  { name: "Indian Institute of Technology Ropar", shortName: "IIT Ropar", code: "IITRPR", state: "Punjab", country: "India", aliases: ["IIT Ropar", "IIT Rupnagar"] },
  { name: "Indian Institute of Technology Jodhpur", shortName: "IIT Jodhpur", code: "IITJ", state: "Rajasthan", country: "India", aliases: ["IITJ", "IIT Jodhpur"] },
  { name: "Indian Institute of Technology Patna", shortName: "IIT Patna", code: "IITP", state: "Bihar", country: "India", aliases: ["IITP", "IIT Patna"] },
  { name: "Indian Institute of Technology Mandi", shortName: "IIT Mandi", code: "IITMND", state: "Himachal Pradesh", country: "India", aliases: ["IIT Mandi", "Kamand"] },
  { name: "Indian Institute of Technology Bhubaneswar", shortName: "IIT Bhubaneswar", code: "IITBBS", state: "Odisha", country: "India", aliases: ["IITBBS", "IIT Bhubaneswar"] },
  { name: "Indian Institute of Technology Tirupati", shortName: "IIT Tirupati", code: "IITTP", state: "Andhra Pradesh", country: "India", aliases: ["IIT Tirupati"] },
  { name: "Indian Institute of Technology Palakkad", shortName: "IIT Palakkad", code: "IITPKD", state: "Kerala", country: "India", aliases: ["IIT Palakkad"] },
  { name: "Indian Institute of Technology (ISM) Dhanbad", shortName: "IIT Dhanbad", code: "IITDHN", state: "Jharkhand", country: "India", aliases: ["ISM Dhanbad", "IIT Dhanbad"] },
  { name: "Indian Institute of Technology Dharwad", shortName: "IIT Dharwad", code: "IITDH", state: "Karnataka", country: "India", aliases: ["IIT Dharwad"] },
  { name: "Indian Institute of Technology Bhilai", shortName: "IIT Bhilai", code: "IITBh", state: "Chhattisgarh", country: "India", aliases: ["IIT Bhilai"] },
  { name: "Indian Institute of Technology Goa", shortName: "IIT Goa", code: "IITGOA", state: "Goa", country: "India", aliases: ["IIT Goa"] },
  { name: "Indian Institute of Technology Jammu", shortName: "IIT Jammu", code: "IITJMU", state: "Jammu and Kashmir", country: "India", aliases: ["IIT Jammu"] },

  // IISc & IISERs
  { name: "Indian Institute of Science Bangalore", shortName: "IISc Bangalore", code: "IISC", state: "Karnataka", country: "India", aliases: ["IISc", "Tata Institute", "Bengaluru"] },
  { name: "Indian Institute of Science Education and Research Pune", shortName: "IISER Pune", code: "IISERP", state: "Maharashtra", country: "India", aliases: ["IISER Pune"] },
  { name: "Indian Institute of Science Education and Research Mohali", shortName: "IISER Mohali", code: "IISERM", state: "Punjab", country: "India", aliases: ["IISER Mohali"] },
  { name: "Indian Institute of Science Education and Research Kolkata", shortName: "IISER Kolkata", code: "IISERK", state: "West Bengal", country: "India", aliases: ["IISER Kolkata"] },
  { name: "Indian Institute of Science Education and Research Bhopal", shortName: "IISER Bhopal", code: "IISERB", state: "Madhya Pradesh", country: "India", aliases: ["IISER Bhopal"] },
  { name: "Indian Institute of Science Education and Research Thiruvananthapuram", shortName: "IISER TVM", code: "IISERTVM", state: "Kerala", country: "India", aliases: ["IISER TVM"] },
  { name: "Indian Institute of Science Education and Research Tirupati", shortName: "IISER Tirupati", code: "IISERTP", state: "Andhra Pradesh", country: "India", aliases: ["IISER Tirupati"] },
  { name: "Indian Institute of Science Education and Research Berhampur", shortName: "IISER Berhampur", code: "IISERBPR", state: "Odisha", country: "India", aliases: ["IISER Berhampur"] },

  // NITs
  { name: "National Institute of Technology Tiruchirappalli", shortName: "NIT Trichy", code: "NITT", state: "Tamil Nadu", country: "India", aliases: ["NITT", "NIT Trichy", "REC Trichy"] },
  { name: "National Institute of Technology Karnataka, Surathkal", shortName: "NIT Surathkal", code: "NITK", state: "Karnataka", country: "India", aliases: ["NITK", "NIT Surathkal", "KREC"] },
  { name: "National Institute of Technology Warangal", shortName: "NIT Warangal", code: "NITW", state: "Telangana", country: "India", aliases: ["NITW", "NIT Warangal", "RECW"] },
  { name: "National Institute of Technology Rourkela", shortName: "NIT Rourkela", code: "NITRKL", state: "Odisha", country: "India", aliases: ["NIT Rourkela", "NITR"] },
  { name: "National Institute of Technology Calicut", shortName: "NIT Calicut", code: "NITC", state: "Kerala", country: "India", aliases: ["NITC", "NIT Calicut", "CREC"] },
  { name: "Motilal Nehru National Institute of Technology Allahabad", shortName: "MNNIT Allahabad", code: "MNNIT", state: "Uttar Pradesh", country: "India", aliases: ["MNNIT", "NIT Allahabad", "Prayagraj"] },
  { name: "Malaviya National Institute of Technology Jaipur", shortName: "MNIT Jaipur", code: "MNIT", state: "Rajasthan", country: "India", aliases: ["MNIT", "NIT Jaipur"] },
  { name: "Visvesvaraya National Institute of Technology Nagpur", shortName: "VNIT Nagpur", code: "VNIT", state: "Maharashtra", country: "India", aliases: ["VNIT", "NIT Nagpur"] },
  { name: "Maulana Azad National Institute of Technology Bhopal", shortName: "MANIT Bhopal", code: "MANIT", state: "Madhya Pradesh", country: "India", aliases: ["MANIT", "NIT Bhopal"] },
  { name: "National Institute of Technology Kurukshetra", shortName: "NIT Kurukshetra", code: "NITKKR", state: "Haryana", country: "India", aliases: ["NIT Kurukshetra"] },
  { name: "National Institute of Technology Durgapur", shortName: "NIT Durgapur", code: "NITDGP", state: "West Bengal", country: "India", aliases: ["NIT Durgapur"] },
  { name: "National Institute of Technology Silchar", shortName: "NIT Silchar", code: "NITS", state: "Assam", country: "India", aliases: ["NIT Silchar"] },
  { name: "National Institute of Technology Jalandhar", shortName: "NIT Jalandhar", code: "NITJ", state: "Punjab", country: "India", aliases: ["NIT Jalandhar"] },
  { name: "National Institute of Technology Meghalaya", shortName: "NIT Meghalaya", code: "NITM", state: "Meghalaya", country: "India", aliases: ["NIT Meghalaya"] },
  { name: "National Institute of Technology Patna", shortName: "NIT Patna", code: "NITP", state: "Bihar", country: "India", aliases: ["NIT Patna"] },
  { name: "National Institute of Technology Raipur", shortName: "NIT Raipur", code: "NITRR", state: "Chhattisgarh", country: "India", aliases: ["NIT Raipur"] },
  { name: "National Institute of Technology Srinagar", shortName: "NIT Srinagar", code: "NITSRI", state: "Jammu and Kashmir", country: "India", aliases: ["NIT Srinagar"] },
  { name: "National Institute of Technology Goa", shortName: "NIT Goa", code: "NITGOA", state: "Goa", country: "India", aliases: ["NIT Goa"] },
  { name: "National Institute of Technology Agartala", shortName: "NIT Agartala", code: "NITA", state: "Tripura", country: "India", aliases: ["NIT Agartala"] },
  { name: "National Institute of Technology Delhi", shortName: "NIT Delhi", code: "NITD", state: "Delhi", country: "India", aliases: ["NIT Delhi"] },
  { name: "National Institute of Technology Hamirpur", shortName: "NIT Hamirpur", code: "NITH", state: "Himachal Pradesh", country: "India", aliases: ["NITH", "NIT Hamirpur"] },
  { name: "National Institute of Technology Jamshedpur", shortName: "NIT Jamshedpur", code: "NITJSR", state: "Jharkhand", country: "India", aliases: ["NIT Jamshedpur"] },
  { name: "National Institute of Technology Manipur", shortName: "NIT Manipur", code: "NITMN", state: "Manipur", country: "India", aliases: ["NIT Manipur"] },
  { name: "National Institute of Technology Mizoram", shortName: "NIT Mizoram", code: "NITMZ", state: "Mizoram", country: "India", aliases: ["NIT Mizoram"] },
  { name: "National Institute of Technology Nagaland", shortName: "NIT Nagaland", code: "NITN", state: "Nagaland", country: "India", aliases: ["NIT Nagaland"] },
  { name: "National Institute of Technology Puducherry", shortName: "NIT Puducherry", code: "NITPY", state: "Puducherry", country: "India", aliases: ["NIT Puducherry", "Karaikal"] },
  { name: "National Institute of Technology Sikkim", shortName: "NIT Sikkim", code: "NITSKM", state: "Sikkim", country: "India", aliases: ["NIT Sikkim"] },
  { name: "National Institute of Technology Uttarakhand", shortName: "NIT Uttarakhand", code: "NITUK", state: "Uttarakhand", country: "India", aliases: ["NIT Uttarakhand", "Srinagar Garhwal"] },
  { name: "National Institute of Technology Andhra Pradesh", shortName: "NIT Andhra Pradesh", code: "NITANP", state: "Andhra Pradesh", country: "India", aliases: ["NIT AP", "Tadepalligudem"] },

  // BITS
  { name: "Birla Institute of Technology and Science, Pilani", shortName: "BITS Pilani", code: "BITSP", state: "Rajasthan", country: "India", aliases: ["BITS Pilani", "BITS", "Pilani"] },
  { name: "BITS Pilani, K. K. Birla Goa Campus", shortName: "BITS Goa", code: "BITSGoa", state: "Goa", country: "India", aliases: ["BITS Goa", "BITS Zuarinagar"] },
  { name: "BITS Pilani, Hyderabad Campus", shortName: "BITS Hyderabad", code: "BITSHyd", state: "Telangana", country: "India", aliases: ["BITS Hyderabad", "BITS Shamirpet"] },

  // IIITs
  { name: "International Institute of Information Technology, Hyderabad", shortName: "IIIT Hyderabad", code: "IIITH", state: "Telangana", country: "India", aliases: ["IIITH", "IIIT-H", "Gachibowli"] },
  { name: "International Institute of Information Technology, Bangalore", shortName: "IIIT Bangalore", code: "IIITB", state: "Karnataka", country: "India", aliases: ["IIITB", "IIIT-B", "Electronic City"] },
  { name: "Indraprastha Institute of Information Technology Delhi", shortName: "IIIT Delhi", code: "IIITD", state: "Delhi", country: "India", aliases: ["IIITD", "IIIT-D", "Okhla"] },
  { name: "Indian Institute of Information Technology Allahabad", shortName: "IIIT Allahabad", code: "IIITA", state: "Uttar Pradesh", country: "India", aliases: ["IIITA", "Jhalwa"] },
  { name: "Indian Institute of Information Technology Gwalior (ABV-IIITM)", shortName: "IIITM Gwalior", code: "IIITMG", state: "Madhya Pradesh", country: "India", aliases: ["ABV-IIITM", "IIIT Gwalior"] },
  { name: "Indian Institute of Information Technology, Design and Manufacturing Jabalpur", shortName: "IIITDM Jabalpur", code: "IIITDMJ", state: "Madhya Pradesh", country: "India", aliases: ["IIITDMJ"] },
  { name: "Indian Institute of Information Technology, Design and Manufacturing Kancheepuram", shortName: "IIITDM Kancheepuram", code: "IIITDMK", state: "Tamil Nadu", country: "India", aliases: ["IIITDM Chennai"] },
  { name: "Indian Institute of Information Technology Lucknow", shortName: "IIIT Lucknow", code: "IIITL", state: "Uttar Pradesh", country: "India", aliases: ["IIITL"] },
  { name: "Indian Institute of Information Technology Pune", shortName: "IIIT Pune", code: "IIITP", state: "Maharashtra", country: "India", aliases: ["IIIT Pune"] },
  { name: "Indian Institute of Information Technology Sri City", shortName: "IIIT Sri City", code: "IIITS", state: "Andhra Pradesh", country: "India", aliases: ["IIIT Sri City", "Chittoor"] },
  { name: "Indian Institute of Information Technology Vadodara", shortName: "IIIT Vadodara", code: "IIITV", state: "Gujarat", country: "India", aliases: ["IIIT Vadodara", "Gandhinagar"] },
  { name: "Indian Institute of Information Technology Guwahati", shortName: "IIIT Guwahati", code: "IIITG", state: "Assam", country: "India", aliases: ["IIIT Guwahati"] },
  { name: "Indian Institute of Information Technology Kota", shortName: "IIIT Kota", code: "IIITK", state: "Rajasthan", country: "India", aliases: ["IIIT Kota"] },
  { name: "Indian Institute of Information Technology Tiruchirappalli", shortName: "IIIT Trichy", code: "IIITT", state: "Tamil Nadu", country: "India", aliases: ["IIIT Trichy"] },
  { name: "Indian Institute of Information Technology Sonepat", shortName: "IIIT Sonepat", code: "IIITSNP", state: "Haryana", country: "India", aliases: ["IIIT Sonepat"] },
  { name: "Indian Institute of Information Technology Kalyani", shortName: "IIIT Kalyani", code: "IIITKL", state: "West Bengal", country: "India", aliases: ["IIIT Kalyani"] },
  { name: "Indian Institute of Information Technology Una", shortName: "IIIT Una", code: "IIITU", state: "Himachal Pradesh", country: "India", aliases: ["IIIT Una"] },
  { name: "Indian Institute of Information Technology Surat", shortName: "IIIT Surat", code: "IIITSRT", state: "Gujarat", country: "India", aliases: ["IIIT Surat"] },
  { name: "Indian Institute of Information Technology Bhopal", shortName: "IIIT Bhopal", code: "IIITBPL", state: "Madhya Pradesh", country: "India", aliases: ["IIIT Bhopal"] },
  { name: "Indian Institute of Information Technology Bhagalpur", shortName: "IIIT Bhagalpur", code: "IIITBGP", state: "Bihar", country: "India", aliases: ["IIIT Bhagalpur"] },
  { name: "Indian Institute of Information Technology Agartala", shortName: "IIIT Agartala", code: "IIITAGT", state: "Tripura", country: "India", aliases: ["IIIT Agartala"] },
  { name: "Indian Institute of Information Technology Raichur", shortName: "IIIT Raichur", code: "IIITR", state: "Karnataka", country: "India", aliases: ["IIIT Raichur"] },
  { name: "Indian Institute of Information Technology Dharwad", shortName: "IIIT Dharwad", code: "IIITDWD", state: "Karnataka", country: "India", aliases: ["IIIT Dharwad"] },
  { name: "Indian Institute of Information Technology Kottayam", shortName: "IIIT Kottayam", code: "IIITKTY", state: "Kerala", country: "India", aliases: ["IIIT Kottayam", "Valavoor"] },
  { name: "Indian Institute of Information Technology Manipur", shortName: "IIIT Manipur", code: "IIITMN", state: "Manipur", country: "India", aliases: ["IIIT Manipur"] },
  { name: "Indian Institute of Information Technology Nagpur", shortName: "IIIT Nagpur", code: "IIITN", state: "Maharashtra", country: "India", aliases: ["IIIT Nagpur"] },
  { name: "Indian Institute of Information Technology Ranchi", shortName: "IIIT Ranchi", code: "IIITRNC", state: "Jharkhand", country: "India", aliases: ["IIIT Ranchi"] },
  { name: "Indian Institute of Information Technology, Design and Manufacturing Kurnool", shortName: "IIITDM Kurnool", code: "IIITDMKL", state: "Andhra Pradesh", country: "India", aliases: ["IIITDM Kurnool"] },

  // Delhi & NCR Premier
  { name: "Delhi Technological University", shortName: "DTU", code: "DTU", state: "Delhi", country: "India", aliases: ["DTU", "DCE", "Delhi College of Engineering", "Bawana"] },
  { name: "Netaji Subhas University of Technology", shortName: "NSUT", code: "NSUT", state: "Delhi", country: "India", aliases: ["NSUT", "NSIT", "Dwarka"] },
  { name: "University of Delhi", shortName: "Delhi University", code: "DU", state: "Delhi", country: "India", aliases: ["DU", "Delhi University", "North Campus", "South Campus", "CIC"] },
  { name: "Guru Gobind Singh Indraprastha University", shortName: "GGSIPU Delhi", code: "IPU", state: "Delhi", country: "India", aliases: ["IPU", "IP University", "Dwarka"] },
  { name: "Jamia Millia Islamia, New Delhi", shortName: "JMI New Delhi", code: "JMI", state: "Delhi", country: "India", aliases: ["JMI", "Jamia"] },
  { name: "Jawaharlal Nehru University, New Delhi", shortName: "JNU New Delhi", code: "JNU", state: "Delhi", country: "India", aliases: ["JNU", "SCSS"] },
  { name: "Maharaja Agrasen Institute of Technology, Delhi", shortName: "MAIT Delhi", code: "MAIT", state: "Delhi", country: "India", aliases: ["MAIT", "Rohini"] },
  { name: "Bharati Vidyapeeth's College of Engineering, Delhi", shortName: "BVCOE Delhi", code: "BVCOE", state: "Delhi", country: "India", aliases: ["BVCOE", "Paschim Vihar"] },
  { name: "Indira Gandhi Delhi Technical University for Women", shortName: "IGDTUW Delhi", code: "IGDTUW", state: "Delhi", country: "India", aliases: ["IGDTUW", "Kashmere Gate"] },

  // Premier Private & State Tech
  { name: "Vellore Institute of Technology, Vellore", shortName: "VIT Vellore", code: "VIT", state: "Tamil Nadu", country: "India", aliases: ["VIT", "VIT Vellore"] },
  { name: "Vellore Institute of Technology, Chennai", shortName: "VIT Chennai", code: "VITC", state: "Tamil Nadu", country: "India", aliases: ["VIT Chennai", "Vandalur"] },
  { name: "Vellore Institute of Technology, AP", shortName: "VIT AP", code: "VITAP", state: "Andhra Pradesh", country: "India", aliases: ["VIT AP", "Amaravati"] },
  { name: "Vellore Institute of Technology, Bhopal", shortName: "VIT Bhopal", code: "VITB", state: "Madhya Pradesh", country: "India", aliases: ["VIT Bhopal", "Sehore"] },
  { name: "SRM Institute of Science and Technology, Kattankulathur", shortName: "SRM University", code: "SRM", state: "Tamil Nadu", country: "India", aliases: ["SRM", "SRMIST", "KTR"] },
  { name: "SRM Institute of Science and Technology, Ramapuram", shortName: "SRM Ramapuram", code: "SRMR", state: "Tamil Nadu", country: "India", aliases: ["SRM Ramapuram"] },
  { name: "Manipal Academy of Higher Education, Manipal", shortName: "MAHE Manipal", code: "MAHE", state: "Karnataka", country: "India", aliases: ["Manipal", "MIT Manipal"] },
  { name: "Manipal University Jaipur", shortName: "MUJ", code: "MUJ", state: "Rajasthan", country: "India", aliases: ["MUJ", "Manipal Jaipur"] },
  { name: "Sikkim Manipal Institute of Technology", shortName: "SMIT Sikkim", code: "SMIT", state: "Sikkim", country: "India", aliases: ["SMIT", "Majitar"] },
  { name: "Thapar Institute of Engineering and Technology, Patiala", shortName: "Thapar University", code: "TIET", state: "Punjab", country: "India", aliases: ["Thapar", "TIET Patiala"] },
  { name: "Amity University, Noida", shortName: "Amity University", code: "Amity", state: "Uttar Pradesh", country: "India", aliases: ["Amity", "Amity Noida"] },
  { name: "Chandigarh University, Mohali", shortName: "Chandigarh University", code: "CU", state: "Punjab", country: "India", aliases: ["CU", "Chandigarh Univ", "Gharuan"] },
  { name: "Chitkara University, Rajpura", shortName: "Chitkara University", code: "Chitkara", state: "Punjab", country: "India", aliases: ["Chitkara", "Rajpura", "Baddi"] },
  { name: "Lovely Professional University, Phagwara", shortName: "LPU", code: "LPU", state: "Punjab", country: "India", aliases: ["LPU", "Jalandhar"] },
  { name: "Shiv Nadar University, Greater Noida", shortName: "SNU Noida", code: "SNU", state: "Uttar Pradesh", country: "India", aliases: ["SNU", "Shiv Nadar"] },
  { name: "Ashoka University, Sonipat", shortName: "Ashoka University", code: "Ashoka", state: "Haryana", country: "India", aliases: ["Ashoka", "Sonipat"] },
  { name: "Plaksha University, Mohali", shortName: "Plaksha University", code: "Plaksha", state: "Punjab", country: "India", aliases: ["Plaksha", "Mohali"] },

  // Karnataka Premier Tech
  { name: "RV College of Engineering, Bangalore", shortName: "RVCE Bangalore", code: "RVCE", state: "Karnataka", country: "India", aliases: ["RVCE", "RV College", "Mysore Road"] },
  { name: "BMS College of Engineering, Bangalore", shortName: "BMSCE Bangalore", code: "BMSCE", state: "Karnataka", country: "India", aliases: ["BMSCE", "Basavanagudi"] },
  { name: "PES University, Bangalore", shortName: "PES University", code: "PESU", state: "Karnataka", country: "India", aliases: ["PES", "PESIT", "Ring Road", "Electronic City"] },
  { name: "MS Ramaiah Institute of Technology, Bangalore", shortName: "MSRIT Bangalore", code: "MSRIT", state: "Karnataka", country: "India", aliases: ["MSRIT", "Ramaiah"] },
  { name: "Dayananda Sagar College of Engineering, Bangalore", shortName: "DSCE Bangalore", code: "DSCE", state: "Karnataka", country: "India", aliases: ["DSCE", "Dayananda Sagar"] },
  { name: "Bangalore Institute of Technology", shortName: "BIT Bangalore", code: "BITB", state: "Karnataka", country: "India", aliases: ["BIT Bangalore", "K.R. Road"] },
  { name: "BMS Institute of Technology and Management, Bangalore", shortName: "BMSIT Bangalore", code: "BMSIT", state: "Karnataka", country: "India", aliases: ["BMSIT", "Yelahanka"] },
  { name: "Sir M. Visvesvaraya Institute of Technology, Bangalore", shortName: "Sir MVIT", code: "SMVIT", state: "Karnataka", country: "India", aliases: ["Sir MVIT", "Hunasamaranahalli"] },
  { name: "Siddaganga Institute of Technology, Tumkur", shortName: "SIT Tumkur", code: "SITT", state: "Karnataka", country: "India", aliases: ["SIT Tumkur"] },
  { name: "National Institute of Engineering, Mysore", shortName: "NIE Mysore", code: "NIE", state: "Karnataka", country: "India", aliases: ["NIE Mysore"] },
  { name: "Visvesvaraya Technological University, Belagavi", shortName: "VTU", code: "VTU", state: "Karnataka", country: "India", aliases: ["VTU", "Belagavi"] },

  // Maharashtra Premier Tech
  { name: "College of Engineering Pune", shortName: "COEP Tech", code: "COEP", state: "Maharashtra", country: "India", aliases: ["COEP", "Shivajinagar"] },
  { name: "Veermata Jijabai Technological Institute, Mumbai", shortName: "VJTI Mumbai", code: "VJTI", state: "Maharashtra", country: "India", aliases: ["VJTI", "Matunga"] },
  { name: "Sardar Patel Institute of Technology, Mumbai", shortName: "SPIT Mumbai", code: "SPIT", state: "Maharashtra", country: "India", aliases: ["SPIT", "Andheri", "Bhavan's"] },
  { name: "MIT World Peace University, Pune", shortName: "MIT-WPU Pune", code: "MITWPU", state: "Maharashtra", country: "India", aliases: ["MIT Pune", "MIT-WPU", "Kothrud"] },
  { name: "Pune Institute of Computer Technology", shortName: "PICT Pune", code: "PICT", state: "Maharashtra", country: "India", aliases: ["PICT", "Dhankawadi"] },
  { name: "Vishwakarma Institute of Technology, Pune", shortName: "VIT Pune", code: "VITP", state: "Maharashtra", country: "India", aliases: ["VIT Pune", "Bibwewadi"] },
  { name: "Walchand College of Engineering, Sangli", shortName: "WCE Sangli", code: "WCE", state: "Maharashtra", country: "India", aliases: ["WCE Sangli", "Walchand"] },
  { name: "Dwarkadas J. Sanghvi College of Engineering, Mumbai", shortName: "DJSCE Mumbai", code: "DJSCE", state: "Maharashtra", country: "India", aliases: ["DJ Sanghvi", "Vile Parle"] },
  { name: "K. J. Somaiya College of Engineering, Mumbai", shortName: "KJSCE Mumbai", code: "KJSCE", state: "Maharashtra", country: "India", aliases: ["KJ Somaiya", "Vidyavihar"] },
  { name: "Thadomal Shahani Engineering College, Mumbai", shortName: "TSEC Mumbai", code: "TSEC", state: "Maharashtra", country: "India", aliases: ["TSEC", "Bandra"] },
  { name: "Government College of Engineering, Aurangabad", shortName: "GECA Aurangabad", code: "GECA", state: "Maharashtra", country: "India", aliases: ["GECA"] },
  { name: "Government College of Engineering, Amravati", shortName: "GCOEA Amravati", code: "GCOEA", state: "Maharashtra", country: "India", aliases: ["GCOEA"] },

  // Tamil Nadu Premier Tech
  { name: "Anna University, Chennai", shortName: "Anna University", code: "AU", state: "Tamil Nadu", country: "India", aliases: ["Anna University", "CEG", "Guindy", "ACTech"] },
  { name: "PSG College of Technology, Coimbatore", shortName: "PSG Tech", code: "PSG", state: "Tamil Nadu", country: "India", aliases: ["PSG", "PSG Tech", "Peelamedu"] },
  { name: "PSG Institute of Technology and Applied Research", shortName: "PSG iTech", code: "PSGiTech", state: "Tamil Nadu", country: "India", aliases: ["PSG iTech", "Neelambur"] },
  { name: "SSN College of Engineering, Chennai", shortName: "SSN Chennai", code: "SSN", state: "Tamil Nadu", country: "India", aliases: ["SSN", "Kalavakkam"] },
  { name: "Thiagarajar College of Engineering, Madurai", shortName: "TCE Madurai", code: "TCE", state: "Tamil Nadu", country: "India", aliases: ["TCE", "Thiruparankundram"] },
  { name: "Coimbatore Institute of Technology", shortName: "CIT Coimbatore", code: "CIT", state: "Tamil Nadu", country: "India", aliases: ["CIT", "Civil Aerodrome"] },
  { name: "Government College of Technology, Coimbatore", shortName: "GCT Coimbatore", code: "GCT", state: "Tamil Nadu", country: "India", aliases: ["GCT"] },
  { name: "Kumaraguru College of Technology, Coimbatore", shortName: "KCT Coimbatore", code: "KCT", state: "Tamil Nadu", country: "India", aliases: ["KCT", "Saravanampatti"] },
  { name: "Sathyabama Institute of Science and Technology, Chennai", shortName: "Sathyabama Chennai", code: "SIST", state: "Tamil Nadu", country: "India", aliases: ["Sathyabama", "Jeppiaar"] },
  { name: "SASTRA Deemed University, Thanjavur", shortName: "SASTRA University", code: "SASTRA", state: "Tamil Nadu", country: "India", aliases: ["SASTRA", "Tirumalaisamudram"] },
  { name: "Kalasalingam Academy of Research and Education", shortName: "KARE Krishnankoil", code: "KARE", state: "Tamil Nadu", country: "India", aliases: ["Kalasalingam"] },

  // Telangana & Andhra Pradesh Premier Tech
  { name: "Chaitanya Bharathi Institute of Technology, Hyderabad", shortName: "CBIT Hyderabad", code: "CBIT", state: "Telangana", country: "India", aliases: ["CBIT", "Gandipet"] },
  { name: "Vasavi College of Engineering, Hyderabad", shortName: "Vasavi Hyderabad", code: "VCE", state: "Telangana", country: "India", aliases: ["VCE", "Ibrahimbagh"] },
  { name: "VNR Vignana Jyothi Institute of Engineering and Technology, Hyderabad", shortName: "VNR VJIET", code: "VNRVJIET", state: "Telangana", country: "India", aliases: ["VNR", "Bachupally"] },
  { name: "Gokaraju Rangaraju Institute of Engineering and Technology, Hyderabad", shortName: "GRIET Hyderabad", code: "GRIET", state: "Telangana", country: "India", aliases: ["GRIET", "Bachupally"] },
  { name: "Osmania University College of Engineering, Hyderabad", shortName: "OUCE Hyderabad", code: "OUCE", state: "Telangana", country: "India", aliases: ["OUCE", "Osmania"] },
  { name: "JNTU College of Engineering Hyderabad", shortName: "JNTUH Hyderabad", code: "JNTUH", state: "Telangana", country: "India", aliases: ["JNTUH", "Kukatpally"] },
  { name: "JNTU College of Engineering Kakinada", shortName: "JNTUK Kakinada", code: "JNTUK", state: "Andhra Pradesh", country: "India", aliases: ["JNTUK"] },
  { name: "Andhra University College of Engineering, Visakhapatnam", shortName: "AUCE Vizag", code: "AUCE", state: "Andhra Pradesh", country: "India", aliases: ["AUCE", "Vizag"] },
  { name: "Gayatri Vidya Parishad College of Engineering, Visakhapatnam", shortName: "GVPCE Vizag", code: "GVPCE", state: "Andhra Pradesh", country: "India", aliases: ["GVPCE", "Madhurawada"] },
  { name: "Sree Vidyanikethan Engineering College, Tirupati", shortName: "SVEC Tirupati", code: "SVEC", state: "Andhra Pradesh", country: "India", aliases: ["SVEC", "Mohan Babu University"] },
  { name: "KL University, Vaddeswaram", shortName: "KLU Guntur", code: "KLU", state: "Andhra Pradesh", country: "India", aliases: ["KL University", "Koneru Lakshmaiah"] },

  // West Bengal & East Premier
  { name: "Jadavpur University, Kolkata", shortName: "Jadavpur University", code: "JU", state: "West Bengal", country: "India", aliases: ["JU", "Jadavpur"] },
  { name: "Indian Institute of Engineering Science and Technology, Shibpur", shortName: "IIEST Shibpur", code: "IIEST", state: "West Bengal", country: "India", aliases: ["IIEST", "BESU", "Shibpur"] },
  { name: "Heritage Institute of Technology, Kolkata", shortName: "HIT Kolkata", code: "HITK", state: "West Bengal", country: "India", aliases: ["Heritage", "HIT Kolkata", "Anandapur"] },
  { name: "Institute of Engineering and Management, Kolkata", shortName: "IEM Kolkata", code: "IEM", state: "West Bengal", country: "India", aliases: ["IEM", "Salt Lake"] },
  { name: "Kalyani Government Engineering College", shortName: "KGEC Kalyani", code: "KGEC", state: "West Bengal", country: "India", aliases: ["KGEC", "Nadia"] },
  { name: "Jalpaiguri Government Engineering College", shortName: "JGEC Jalpaiguri", code: "JGEC", state: "West Bengal", country: "India", aliases: ["JGEC"] },
  { name: "Kalinga Institute of Industrial Technology, Bhubaneswar", shortName: "KIIT University", code: "KIIT", state: "Odisha", country: "India", aliases: ["KIIT", "Bhubaneswar"] },
  { name: "Siksha 'O' Anusandhan, Bhubaneswar", shortName: "SOA University", code: "ITER", state: "Odisha", country: "India", aliases: ["SOA", "ITER Bhubaneswar"] },
  { name: "Birla Institute of Technology, Mesra", shortName: "BIT Mesra", code: "BITM", state: "Jharkhand", country: "India", aliases: ["BIT Mesra", "Ranchi"] },

  // Kerala Premier Tech
  { name: "College of Engineering Trivandrum", shortName: "CET Trivandrum", code: "CET", state: "Kerala", country: "India", aliases: ["CET", "Kulathoor"] },
  { name: "Government Engineering College Thrissur", shortName: "GECT Thrissur", code: "GECT", state: "Kerala", country: "India", aliases: ["GECT", "Ramavarmapuram"] },
  { name: "Model Engineering College, Kochi", shortName: "MEC Kochi", code: "MEC", state: "Kerala", country: "India", aliases: ["MEC", "Thrikkakara"] },
  { name: "TKM College of Engineering, Kollam", shortName: "TKM Kollam", code: "TKMCE", state: "Kerala", country: "India", aliases: ["TKM", "Karicode"] },
  { name: "Cochin University of Science and Technology", shortName: "CUSAT Kochi", code: "CUSAT", state: "Kerala", country: "India", aliases: ["CUSAT", "Kalamassery"] },
  { name: "Rajagiri School of Engineering and Technology, Kochi", shortName: "RSET Kochi", code: "RSET", state: "Kerala", country: "India", aliases: ["RSET", "Kakkanad"] },

  // North & Central Premier
  { name: "Aligarh Muslim University, Aligarh", shortName: "AMU Aligarh", code: "AMU", state: "Uttar Pradesh", country: "India", aliases: ["AMU", "ZHCET"] },
  { name: "Banaras Hindu University, Varanasi", shortName: "BHU Varanasi", code: "BHU", state: "Uttar Pradesh", country: "India", aliases: ["BHU"] },
  { name: "Panjab University, Chandigarh", shortName: "PU Chandigarh", code: "PU", state: "Chandigarh", country: "India", aliases: ["PU", "UIET"] },
  { name: "Punjab Engineering College, Chandigarh", shortName: "PEC Chandigarh", code: "PEC", state: "Chandigarh", country: "India", aliases: ["PEC"] },
  { name: "Harcourt Butler Technical University, Kanpur", shortName: "HBTU Kanpur", code: "HBTU", state: "Uttar Pradesh", country: "India", aliases: ["HBTU", "HBTI"] },
  { name: "Madan Mohan Malaviya University of Technology, Gorakhpur", shortName: "MMMUT Gorakhpur", code: "MMMUT", state: "Uttar Pradesh", country: "India", aliases: ["MMMUT", "MMMIC"] },
  { name: "Jaypee Institute of Information Technology, Noida", shortName: "JIIT Noida", code: "JIIT", state: "Uttar Pradesh", country: "India", aliases: ["JIIT", "Sector 62", "Sector 128"] },
  { name: "JSS Academy of Technical Education, Noida", shortName: "JSS Noida", code: "JSSATE", state: "Uttar Pradesh", country: "India", aliases: ["JSS Noida"] },
  { name: "Galgotias University, Greater Noida", shortName: "Galgotias University", code: "GU", state: "Uttar Pradesh", country: "India", aliases: ["Galgotias"] },
  { name: "Sharda University, Greater Noida", shortName: "Sharda University", code: "Sharda", state: "Uttar Pradesh", country: "India", aliases: ["Sharda", "Knowledge Park"] },
  { name: "University of Petroleum and Energy Studies, Dehradun", shortName: "UPES Dehradun", code: "UPES", state: "Uttarakhand", country: "India", aliases: ["UPES", "Bidholi"] },
  { name: "DIT University, Dehradun", shortName: "DIT Dehradun", code: "DITU", state: "Uttarakhand", country: "India", aliases: ["DIT", "Dehradun"] }
];

async function main() {
  console.log("🇮🇳 Starting Indian Institutions Harvester...");

  // 1. Fetch Hipo list and filter strictly for India
  console.log("🌐 Fetching accredited Indian universities from Hipo catalog...");
  let hipoIndian = [];
  try {
    const hipoRes = await fetch("https://raw.githubusercontent.com/Hipo/university-domains-list/master/world_universities_and_domains.json");
    if (hipoRes.ok) {
      const hipoData = await hipoRes.json();
      hipoIndian = hipoData.filter((u) => u.country === "India" && u.name);
      console.log(`   Fetched ${hipoIndian.length} Indian universities from Hipo.`);
    }
  } catch (err) {
    console.warn("⚠️ Could not fetch Hipo dataset:", err.message);
  }

  // 2. Fetch AISHE / Indian Colleges list
  console.log("🌐 Fetching AISHE Indian colleges and universities dataset...");
  let aisheColleges = [];
  try {
    const aisheRes = await fetch("https://raw.githubusercontent.com/VarthanV/Indian-Colleges-List/master/colleges.json");
    if (aisheRes.ok) {
      aisheColleges = await aisheRes.json();
      console.log(`   Fetched ${aisheColleges.length} colleges from AISHE dataset.`);
    }
  } catch (err) {
    console.warn("⚠️ Could not fetch AISHE dataset:", err.message);
  }

  // 3. Merging & Deduplicating
  const institutionMap = new Map();

  function normalize(name) {
    return name
      .toLowerCase()
      .replace(/\s*\(id:[^)]+\)/gi, "")
      .replace(/[^\w\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  // Add premier curated institutes first
  for (const inst of PREMIER_INDIAN_INSTITUTES) {
    const key = normalize(inst.name);
    institutionMap.set(key, {
      name: inst.name.trim(),
      shortName: inst.shortName.trim(),
      code: inst.code,
      state: inst.state,
      country: "India",
      aliases: inst.aliases || [inst.shortName, inst.name],
    });
  }

  // Add Hipo universities
  for (const u of hipoIndian) {
    const key = normalize(u.name);
    if (!institutionMap.has(key)) {
      institutionMap.set(key, {
        name: u.name.trim(),
        shortName: u.name.trim(),
        state: u["state-province"]?.trim() || "",
        country: "India",
        aliases: [u.name.trim()],
      });
    }
  }

  // Add AISHE Universities and Technical/Engineering Colleges
  const techKeywords = [
    "engineering",
    "technology",
    "polytechnic",
    "institute of technology",
    "science",
    "computer",
    "management",
    "university",
    "college of engineering",
    "iit",
    "nit",
    "iiit",
    "bits",
  ];

  for (const item of aisheColleges) {
    // Add parent university if not already present
    if (item.university) {
      const cleanUniv = item.university.replace(/\s*\(Id:[^)]+\)/i, "").trim();
      const uKey = normalize(cleanUniv);
      if (cleanUniv.length > 5 && !institutionMap.has(uKey)) {
        institutionMap.set(uKey, {
          name: cleanUniv,
          shortName: cleanUniv,
          state: item.state || "",
          district: item.district || "",
          country: "India",
          aliases: [cleanUniv],
        });
      }
    }

    // Filter relevant colleges
    if (item.college) {
      const cleanCollege = item.college.replace(/\s*\(Id:[^)]+\)/i, "").trim();
      const lower = cleanCollege.toLowerCase();
      const isTechRelevant = techKeywords.some((k) => lower.includes(k));

      if (isTechRelevant && cleanCollege.length > 5) {
        const cKey = normalize(cleanCollege);
        if (!institutionMap.has(cKey)) {
          const aliases = [cleanCollege];
          if (item.district) aliases.push(item.district);
          if (item.state) aliases.push(item.state);

          institutionMap.set(cKey, {
            name: cleanCollege,
            shortName: cleanCollege,
            state: item.state || "",
            district: item.district || "",
            country: "India",
            aliases,
          });
        }
      }
    }
  }

  const finalDataset = Array.from(institutionMap.values());

  console.log(`\n✅ Total Curated & Scraped Indian Institutions: ${finalDataset.length}`);
  console.log(`   - Verified strictly under Country: "India" (No international institutions).`);

  // Write to destination JSON
  writeFileSync(OUTPUT_FILE, JSON.stringify(finalDataset, null, 2), "utf-8");
  console.log(`💾 Successfully saved to ${OUTPUT_FILE}`);
}

main().catch(console.error);
