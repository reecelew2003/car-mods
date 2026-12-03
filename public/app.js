// Car Mods frontend — plain JS, talks to the REST API in server.js.
// Private by default: the garage only loads after sign-in. A /share/<token>
// link opens a read-only view of one shared car, no sign-in needed.
const $ = (s) => document.querySelector(s);
const STATUSES = ['watching', 'wanted', 'ordered', 'delivered', 'fitted'];
const PLAN_STATUSES = ['Idea', 'Researching', 'Ready to buy', 'In progress', 'Done'];
const FINDER_CATEGORIES = ['coilovers', 'exhaust', 'brakes', 'wheels', 'induction kit', 'intercooler', 'remap', 'lowering springs', 'body kit'];

// ---- Vehicle dropdowns (Add / Edit Car) ---------------------------------
// Makes with popular/current and recent models for each. "Other" lets
// the user type their own make/model instead — nothing here invents a model.
const CAR_MAKES = {
  'Abarth': ['500', '595', '695', '124 Spider', 'Grande Punto'],
  'Alfa Romeo': ['Giulia', 'Stelvio', 'Giulietta', 'MiTo', 'Tonale', 'Junior', '159', 'Brera', '4C', 'Spider'],
  'Alpine': ['A110', 'A290', 'A390'],
  'Aston Martin': ['Vantage', 'DB11', 'DB12', 'DBS', 'DBX', 'Vanquish', 'Valkyrie'],
  'Audi': ['A1', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'Q2', 'Q3', 'Q5', 'Q7', 'e-tron', 'S3', 'RS3', 'RS6', 'TT', 'R8'],
  'Bentley': ['Continental GT', 'Bentayga', 'Flying Spur', 'Mulsanne'],
  'BMW': ['1 Series', '2 Series', '3 Series', '4 Series', '5 Series', '6 Series', '7 Series', '8 Series', 'X1', 'X2', 'X3', 'X4', 'X5', 'X6', 'Z4', 'M2', 'M3', 'M4', 'M5', 'i3', 'i4', 'iX'],
  'BYD': ['Atto 3', 'Dolphin', 'Seal', 'Seal U', 'Han', 'Tang'],
  'Citroen': ['C1', 'C3', 'C3 Aircross', 'C4', 'C5 Aircross', 'C5 X', 'Berlingo', 'Ami', 'e-C4'],
  'Cupra': ['Ateca', 'Formentor', 'Leon', 'Born', 'Tavascan'],
  'Dacia': ['Sandero', 'Duster', 'Jogger', 'Spring', 'Logan', 'Dokker'],
  'DS': ['DS 3', 'DS 4', 'DS 7', 'DS 9'],
  'Ferrari': ['488', 'F8', 'Roma', 'Portofino', '296', 'SF90', 'Purosangue'],
  'Fiat': ['500', 'Panda', 'Tipo', '500X', '500L', 'Doblo', 'Punto'],
  'Ford': ['Fiesta', 'Focus', 'Puma', 'Kuga', 'Mustang', 'Mustang Mach-E', 'Mondeo', 'Ka', 'EcoSport', 'Explorer', 'Capri', 'Ranger', 'Transit'],
  'Genesis': ['G70', 'G80', 'GV60', 'GV70', 'GV80'],
  'Honda': ['Civic', 'Jazz', 'HR-V', 'CR-V', 'Accord', 'Type R', 'e:Ny1', 'NSX', 'Prelude'],
  'Hyundai': ['i10', 'i20', 'i30', 'Kona', 'Tucson', 'Santa Fe', 'Ioniq 5', 'Ioniq 6', 'i30 N', 'Bayon'],
  'Jaguar': ['XE', 'XF', 'F-Pace', 'E-Pace', 'I-Pace', 'F-Type', 'XJ'],
  'Jeep': ['Renegade', 'Compass', 'Wrangler', 'Cherokee', 'Grand Cherokee', 'Avenger'],
  'Kia': ['Ceed', 'Sportage', 'Stonic', 'EV6', 'EV3', 'EV9', 'Picanto', 'Rio', 'Sorento', 'Niro', 'Proceed', 'Stinger'],
  'Lamborghini': ['Huracan', 'Urus', 'Aventador', 'Gallardo'],
  'Land Rover': ['Defender', 'Discovery', 'Discovery Sport', 'Range Rover', 'Range Rover Evoque', 'Range Rover Sport', 'Velar', 'Freelander'],
  'Lexus': ['CT', 'IS', 'ES', 'UX', 'NX', 'RX', 'RZ', 'LC', 'LBX'],
  'Lotus': ['Elise', 'Exige', 'Evora', 'Emira', 'Eletre', 'Elan'],
  'Maserati': ['Ghibli', 'Levante', 'Grecale', 'GranTurismo', 'Quattroporte', 'MC20'],
  'Mazda': ['Mazda2', 'Mazda3', 'Mazda6', 'CX-3', 'CX-5', 'CX-30', 'MX-5', 'MX-30', 'RX-8'],
  'McLaren': ['570S', '720S', 'Artura', 'GT', '600LT', 'P1'],
  'Mercedes-Benz': ['A-Class', 'B-Class', 'C-Class', 'E-Class', 'S-Class', 'CLA', 'CLS', 'GLA', 'GLB', 'GLC', 'GLE', 'GLS', 'G-Class', 'AMG GT', 'EQA', 'EQB', 'EQC'],
  'MG': ['MG3', 'MG4', 'MG5', 'ZS', 'HS', 'MG S5', 'Cyberster'],
  'Mini': ['Cooper', 'Countryman', 'Clubman', 'Convertible', 'Paceman', 'Aceman'],
  'Mitsubishi': ['Outlander', 'Eclipse Cross', 'ASX', 'L200', 'Colt', 'Space Star', 'Shogun'],
  'Nissan': ['Micra', 'Juke', 'Qashqai', 'Leaf', 'GT-R', 'X-Trail', 'Ariya', 'Navara', 'Townstar', '370Z', 'Note'],
  'Peugeot': ['108', '208', '308', '508', '2008', '3008', '5008', 'Rifter', 'Partner'],
  'Polestar': ['Polestar 2', 'Polestar 3', 'Polestar 4'],
  'Porsche': ['911', 'Boxster', 'Cayman', 'Panamera', 'Macan', 'Cayenne', 'Taycan'],
  'Renault': ['Clio', 'Megane', 'Captur', 'Zoe', 'Scenic', 'Austral', 'Arkana', 'Twingo', '5', '4', 'Kangoo'],
  'Seat': ['Ibiza', 'Leon', 'Ateca', 'Arona', 'Alhambra', 'Mii'],
  'Skoda': ['Fabia', 'Octavia', 'Superb', 'Kamiq', 'Karoq', 'Kodiaq', 'Enyaq', 'Scala', 'Citigo', 'Elroq'],
  'Smart': ['ForTwo', 'ForFour', '#1', '#3'],
  'SsangYong / KGM': ['Tivoli', 'Korando', 'Rexton', 'Musso', 'Torres', 'Actyon'],
  'Subaru': ['Impreza', 'Forester', 'Outback', 'XV', 'WRX', 'BRZ', 'Solterra'],
  'Suzuki': ['Swift', 'Vitara', 'Jimny', 'S-Cross', 'Across', 'Ignis', 'Baleno', 'Swace'],
  'Tesla': ['Model 3', 'Model Y', 'Model S', 'Model X', 'Cybertruck'],
  'Toyota': ['Yaris', 'Corolla', 'C-HR', 'RAV4', 'GR86', 'GR Yaris', 'Supra', 'Aygo X', 'Prius', 'Land Cruiser', 'Hilux', 'bZ4X', 'Camry'],
  'Vauxhall': ['Corsa', 'Astra', 'Mokka', 'Grandland', 'Insignia', 'Frontera', 'Combo', 'Vivaro', 'Zafira', 'Adam'],
  'Volkswagen': ['Golf', 'Polo', 'Passat', 'Tiguan', 'T-Roc', 'Up!', 'ID.3', 'ID.4', 'ID. Buzz', 'Arteon', 'Touareg', 'Taigo', 'Transporter'],
  'Volvo': ['XC40', 'XC60', 'XC90', 'V40', 'S60', 'S90', 'V60', 'C40', 'EX30', 'EX90'],
};
// ---- Trim / spec dropdowns -------------------------------------------
// Real trim/spec levels per make + model, keyed "Make Model".
// Trims vary by year/generation, so this is a helpful shortlist,
// not an exact per-year list — "Other" always lets the user type
// their own. Models with no specific list fall back to
// GENERIC_TRIMS. Nothing here is invented: these are trim names
// the manufacturers actually used. DVLA does not return trim,
// so trim is always picked by hand after a registration lookup.
const CAR_TRIMS = {
  "Abarth 124 Spider": ["124 Spider", "GT"],
  "Abarth 500": ["500", "Turismo", "Competizione", "Esseesse"],
  "Abarth 595": ["595", "Turismo", "Competizione", "Esseesse", "Trofeo"],
  "Abarth 695": ["695", "70th Anniversario", "Tributo 131 Rally"],
  "Abarth Grande Punto": ["Grande Punto", "Esseesse"],
  "Alfa Romeo 159": ["Turismo", "Lusso", "Ti"],
  "Alfa Romeo 4C": ["4C", "Spider", "Launch Edition"],
  "Alfa Romeo Brera": ["SV", "S", "Prodrive S"],
  "Alfa Romeo Giulia": ["Sprint", "Veloce", "Ti", "Super", "Quadrifoglio"],
  "Alfa Romeo Giulietta": ["Sprint", "Veloce", "Quadrifoglio Verde", "Sportiva"],
  "Alfa Romeo Junior": ["Elettrica", "Ibrida", "Veloce"],
  "Alfa Romeo MiTo": ["Sprint", "Veloce", "Quadrifoglio Verde"],
  "Alfa Romeo Spider": ["Spider", "JTS"],
  "Alfa Romeo Stelvio": ["Sprint", "Veloce", "Ti", "Quadrifoglio"],
  "Alfa Romeo Tonale": ["Sprint", "Ti", "Veloce", "Tributo Italiano"],
  "Alpine A110": ["A110", "GT", "S", "R", "Legende", "R Turini"],
  "Alpine A290": ["GT", "GT Premium", "GTS"],
  "Alpine A390": ["GT", "GTS"],
  "Aston Martin DB11": ["V8", "V12", "AMR", "Volante"],
  "Aston Martin DB12": ["DB12", "Volante"],
  "Aston Martin DBS": ["Superleggera", "Volante"],
  "Aston Martin DBX": ["DBX", "707"],
  "Aston Martin Valkyrie": ["Valkyrie", "AMR Pro"],
  "Aston Martin Vanquish": ["Vanquish", "Volante"],
  "Aston Martin Vantage": ["Vantage", "F1 Edition", "S", "Roadster"],
  "Audi A1": ["SE", "Sport", "S line", "Black Edition", "S1"],
  "Audi A3": ["SE", "Sport", "S line", "Black Edition", "S3", "RS3"],
  "Audi A4": ["SE", "Sport", "S line", "Black Edition", "S4", "RS4"],
  "Audi A5": ["SE", "Sport", "S line", "Black Edition", "S5", "RS5"],
  "Audi A6": ["SE", "Sport", "S line", "Black Edition", "S6", "RS6"],
  "Audi A7": ["Sport", "S line", "Black Edition", "S7", "RS7"],
  "Audi A8": ["SE", "Sport", "S line", "Black Edition", "S8"],
  "Audi Q2": ["SE", "Sport", "S line", "Black Edition", "SQ2"],
  "Audi Q3": ["SE", "Sport", "S line", "Black Edition", "RS Q3"],
  "Audi Q5": ["SE", "Sport", "S line", "Black Edition", "SQ5"],
  "Audi Q7": ["SE", "Sport", "S line", "Black Edition", "SQ7", "Vorsprung"],
  "Audi R8": ["R8 V10", "R8 V10 performance", "R8 GT"],
  "Audi RS3": ["RS3", "RS3 Carbon Black", "RS3 Vorsprung"],
  "Audi RS6": ["RS6 Avant", "RS6 Avant Carbon Black", "RS6 Avant Vorsprung"],
  "Audi S3": ["S3", "S3 Black Edition", "S3 Vorsprung"],
  "Audi TT": ["Sport", "S line", "Black Edition", "TTS", "TT RS"],
  "Audi e-tron": ["Technik", "Sport", "S line", "Black Edition", "Vorsprung"],
  "BMW 1 Series": ["SE", "Sport", "M Sport", "114i", "114d", "116i", "116d", "118i", "118d", "120i", "120d", "125i", "125d", "M135i", "M140i"],
  "BMW 2 Series": ["SE", "Sport", "M Sport", "216d", "218i", "218d", "220i", "220d", "225i", "225d", "228i", "230i", "M235i", "M240i"],
  "BMW 3 Series": ["SE", "Sport", "M Sport", "316i", "316d", "318i", "318d", "320i", "320d", "320e", "325i", "325d", "328i", "330i", "330d", "330e", "335i", "335d", "340i", "M340i", "M340d", "M3", "M3 Competition"],
  "BMW 4 Series": ["SE", "M Sport", "420i", "420d", "425d", "428i", "430i", "430d", "435i", "435d", "440i", "M440i", "M440d", "M4", "M4 Competition"],
  "BMW 5 Series": ["SE", "M Sport", "518d", "520i", "520d", "525i", "525d", "528i", "530i", "530d", "530e", "535i", "535d", "540i", "540d", "545e", "M550i", "M550d", "M5", "M5 Competition"],
  "BMW 6 Series": ["SE", "M Sport", "630i", "635d", "640i", "640d", "650i", "650d", "M6"],
  "BMW 7 Series": ["SE", "M Sport", "730i", "730d", "740i", "740d", "740e", "750i", "750d", "760i", "760Li", "M760i", "M760e"],
  "BMW 8 Series": ["M Sport", "840i", "840d", "850i", "M850i", "M8"],
  "BMW M2": ["M2", "M2 Competition", "M2 CS"],
  "BMW M3": ["M3", "M3 Competition", "M3 CS"],
  "BMW M4": ["M4", "M4 Competition", "M4 CSL"],
  "BMW M5": ["M5", "M5 Competition", "M5 CS"],
  "BMW X1": ["SE", "Sport", "xLine", "M Sport", "sDrive16d", "sDrive18i", "sDrive18d", "sDrive20i", "sDrive20d", "xDrive20d", "xDrive23d", "xDrive25e", "M35i"],
  "BMW X2": ["SE", "Sport", "M Sport", "sDrive18i", "sDrive18d", "sDrive20i", "sDrive20d", "xDrive20d", "xDrive25e", "M35i"],
  "BMW X3": ["SE", "Sport", "xLine", "M Sport", "sDrive18d", "xDrive20i", "xDrive20d", "xDrive30i", "xDrive30d", "xDrive30e", "M40i", "M40d"],
  "BMW X4": ["SE", "xLine", "M Sport", "xDrive20i", "xDrive20d", "xDrive30i", "xDrive30d", "M40i", "M40d"],
  "BMW X5": ["SE", "xLine", "M Sport", "xDrive30d", "xDrive40i", "xDrive40d", "xDrive45e", "xDrive50e", "M50i", "M50d", "M"],
  "BMW X6": ["xLine", "M Sport", "xDrive30d", "xDrive40i", "xDrive40d", "M50i", "M50d", "M"],
  "BMW Z4": ["Sport", "M Sport", "sDrive18i", "sDrive20i", "sDrive23i", "sDrive28i", "sDrive30i", "sDrive35i", "M40i"],
  "BMW i3": ["i3", "i3s"],
  "BMW i4": ["eDrive35", "eDrive40", "xDrive40", "M50"],
  "BMW iX": ["xDrive40", "xDrive50", "M60"],
  "BYD Atto 3": ["Comfort", "Design"],
  "BYD Dolphin": ["Active", "Boost", "Comfort", "Design"],
  "BYD Han": ["Executive", "Design"],
  "BYD Seal": ["Design", "Excellence", "Excellence AWD"],
  "BYD Seal U": ["Comfort", "Design"],
  "BYD Tang": ["Flagship"],
  "Bentley Bentayga": ["Bentayga", "S", "Speed", "EWB"],
  "Bentley Continental GT": ["GT", "GT Speed", "Mulliner"],
  "Bentley Flying Spur": ["Flying Spur", "S", "Speed", "Mulliner"],
  "Bentley Mulsanne": ["Mulsanne", "Speed"],
  "Citroen Ami": ["Ami", "Pop", "Vibe"],
  "Citroen Berlingo": ["Feel", "Flair", "XTR"],
  "Citroen C1": ["Touch", "Feel", "Flair"],
  "Citroen C3": ["Feel", "Flair", "Shine", "Plus", "Max"],
  "Citroen C3 Aircross": ["Feel", "Flair", "Shine", "Plus", "Max"],
  "Citroen C4": ["Feel", "Shine", "Plus", "Max", "Flair"],
  "Citroen C5 Aircross": ["Feel", "Flair", "Shine", "Plus", "Max"],
  "Citroen C5 X": ["Feel", "Shine", "Plus", "Max"],
  "Citroen e-C4": ["Feel", "Shine", "Plus", "Max"],
  "Cupra Ateca": ["V1", "V2", "VZ1", "VZ2", "VZ3"],
  "Cupra Born": ["V1", "V2", "V3", "VZ"],
  "Cupra Formentor": ["V1", "V2", "VZ1", "VZ2", "VZ3"],
  "Cupra Leon": ["V1", "V2", "VZ1", "VZ2", "VZ3"],
  "Cupra Tavascan": ["V1", "V2", "VZ"],
  "DS DS 3": ["Bastille", "Rivoli", "Opera", "Performance Line"],
  "DS DS 4": ["Bastille", "Rivoli", "Opera", "Performance Line", "Trocadero"],
  "DS DS 7": ["Bastille", "Rivoli", "Opera", "Performance Line", "E-Tense"],
  "DS DS 9": ["Rivoli", "Opera", "Performance Line"],
  "Dacia Dokker": ["Access", "Ambiance", "Laureate"],
  "Dacia Duster": ["Essential", "Expression", "Journey", "Extreme"],
  "Dacia Jogger": ["Essential", "Expression", "Journey", "Extreme"],
  "Dacia Logan": ["Access", "Essential", "Expression"],
  "Dacia Sandero": ["Essential", "Expression", "Journey", "Extreme"],
  "Dacia Spring": ["Essential", "Expression", "Extreme"],
  "Ferrari 296": ["GTB", "GTS"],
  "Ferrari 488": ["GTB", "Spider", "Pista"],
  "Ferrari F8": ["Tributo", "Spider"],
  "Ferrari Portofino": ["Portofino", "M"],
  "Ferrari Purosangue": ["Purosangue"],
  "Ferrari Roma": ["Roma", "Spider"],
  "Ferrari SF90": ["Stradale", "Spider"],
  "Fiat 500": ["Pop", "Lounge", "Sport", "S", "Cult", "Dolcevita"],
  "Fiat 500L": ["Pop", "Lounge", "Cross"],
  "Fiat 500X": ["Pop", "Lounge", "Cross", "Sport"],
  "Fiat Doblo": ["Pop", "Lounge"],
  "Fiat Panda": ["Pop", "Lounge", "Cross", "City Cross"],
  "Fiat Punto": ["Pop", "Easy", "Lounge", "Sporting"],
  "Fiat Tipo": ["Easy", "Lounge", "Cross", "S-Design"],
  "Ford Capri": ["Select", "Premium"],
  "Ford EcoSport": ["Zetec", "Titanium", "ST-Line"],
  "Ford Explorer": ["Platinum", "ST-Line", "Premium"],
  "Ford Fiesta": ["Studio", "Style", "Zetec", "Zetec S", "Titanium", "Titanium X", "ST-Line", "ST-Line X", "ST", "ST-1", "ST-2", "ST-3", "Vignale", "Active", "Active X", "Trend"],
  "Ford Focus": ["Studio", "Style", "Zetec", "Zetec S", "Titanium", "Titanium X", "ST-Line", "ST-Line X", "ST", "ST-1", "ST-2", "ST-3", "RS", "RS Edition", "Vignale", "Active", "Active X"],
  "Ford Ka": ["Studio", "Style", "Zetec", "Titanium"],
  "Ford Kuga": ["Zetec", "Titanium", "ST-Line", "ST-Line X", "Vignale"],
  "Ford Mondeo": ["Edge", "Zetec", "Titanium", "Titanium X", "ST-Line", "Vignale", "ST220", "Ghia", "Ghia X"],
  "Ford Mustang": ["EcoBoost", "GT", "GT Premium", "Mach 1", "Dark Horse", "Bullitt"],
  "Ford Mustang Mach-E": ["Select", "Premium", "GT", "Rally", "California Route 1"],
  "Ford Puma": ["Titanium", "ST-Line", "ST-Line X", "ST", "Vignale"],
  "Ford Ranger": ["XL", "XLT", "Wildtrak", "Raptor", "Limited", "Stormtrak"],
  "Ford Transit": ["Leader", "Trend", "Limited", "Trail", "Sport"],
  "Genesis G70": ["Premium", "Sport", "Luxury"],
  "Genesis G80": ["Premium", "Luxury"],
  "Genesis GV60": ["Premium", "Sport", "Sport Plus"],
  "Genesis GV70": ["Premium", "Luxury", "Sport"],
  "Genesis GV80": ["Premium", "Luxury"],
  "Honda Accord": ["ES", "EX", "Type S", "Type R"],
  "Honda CR-V": ["Elegance", "Sport", "EX", "Advance"],
  "Honda Civic": ["SE", "SR", "EX", "Sport", "Type R", "Type R GT"],
  "Honda HR-V": ["Elegance", "Advance", "Advance Style"],
  "Honda Jazz": ["SE", "SR", "EX", "Advance", "Crosstar"],
  "Honda NSX": ["NSX"],
  "Honda Prelude": ["Prelude"],
  "Honda Type R": ["Type R", "Type R GT"],
  "Honda e:Ny1": ["Elegance", "Advance"],
  "Hyundai Bayon": ["SE", "SE Connect", "Premium"],
  "Hyundai Ioniq 5": ["SE Connect", "Premium", "Ultimate", "N"],
  "Hyundai Ioniq 6": ["SE Connect", "Premium", "Ultimate", "First Edition"],
  "Hyundai Kona": ["SE", "SE Connect", "Premium", "N Line", "N", "Ultimate"],
  "Hyundai Santa Fe": ["Premium", "Ultimate", "Calligraphy"],
  "Hyundai Tucson": ["SE", "SE Connect", "Premium", "N Line", "Ultimate"],
  "Hyundai i10": ["SE", "SE Connect", "Premium", "N Line"],
  "Hyundai i20": ["SE", "SE Connect", "Premium", "N Line", "N"],
  "Hyundai i30": ["SE", "SE Connect", "Premium", "N Line", "N"],
  "Hyundai i30 N": ["N", "N Performance"],
  "Jaguar E-Pace": ["S", "SE", "R-Dynamic", "HSE"],
  "Jaguar F-Pace": ["Prestige", "R-Sport", "Portfolio", "S", "SVR"],
  "Jaguar F-Type": ["R-Dynamic", "R", "SVR", "P450", "P575"],
  "Jaguar I-Pace": ["S", "SE", "HSE", "400 Sport"],
  "Jaguar XE": ["S", "SE", "R-Sport", "Portfolio", "R-Dynamic", "300 Sport"],
  "Jaguar XF": ["SE", "R-Sport", "Portfolio", "R-Dynamic", "300 Sport"],
  "Jaguar XJ": ["Luxury", "Premium Luxury", "Portfolio", "Autobiography", "XJR"],
  "Jeep Avenger": ["Longitude", "Altitude", "Summit"],
  "Jeep Cherokee": ["Longitude", "Limited", "Trailhawk"],
  "Jeep Compass": ["Longitude", "Limited", "Trailhawk", "S"],
  "Jeep Grand Cherokee": ["Limited", "Overland", "Summit", "Trailhawk"],
  "Jeep Renegade": ["Longitude", "Limited", "Trailhawk"],
  "Jeep Wrangler": ["Sport", "Sahara", "Rubicon"],
  "Kia Ceed": ["2", "3", "4", "GT-Line", "GT", "GT-Line S"],
  "Kia EV3": ["Air", "GT-Line", "GT-Line S"],
  "Kia EV6": ["Air", "GT-Line", "GT-Line S", "GT"],
  "Kia EV9": ["Air", "GT-Line", "GT-Line S"],
  "Kia Niro": ["2", "3", "4"],
  "Kia Picanto": ["1", "2", "3", "GT-Line", "GT-Line S"],
  "Kia Proceed": ["GT-Line", "GT", "GT-Line S"],
  "Kia Rio": ["1", "2", "3", "GT-Line S"],
  "Kia Sorento": ["2", "3", "4", "GT-Line S"],
  "Kia Sportage": ["2", "3", "4", "GT-Line", "GT-Line S"],
  "Kia Stinger": ["GT-Line", "GT", "GT S"],
  "Kia Stonic": ["2", "3", "GT-Line", "GT-Line S"],
  "Lamborghini Aventador": ["S", "SVJ", "Ultimae"],
  "Lamborghini Gallardo": ["Gallardo", "Superleggera", "LP560-4"],
  "Lamborghini Huracan": ["Evo", "STO", "Tecnica", "Sterrato"],
  "Lamborghini Urus": ["Urus", "S", "Performante", "SE"],
  "Land Rover Defender": ["S", "SE", "HSE", "X-Dynamic", "X", "V8"],
  "Land Rover Discovery": ["S", "SE", "HSE", "HSE Luxury", "Landmark"],
  "Land Rover Discovery Sport": ["S", "SE", "HSE", "HSE Luxury", "R-Dynamic"],
  "Land Rover Freelander": ["S", "SE", "HSE", "Sport"],
  "Land Rover Range Rover": ["Vogue", "Vogue SE", "Autobiography", "SVAutobiography", "HSE"],
  "Land Rover Range Rover Evoque": ["S", "SE", "HSE", "R-Dynamic", "Autobiography"],
  "Land Rover Range Rover Sport": ["S", "SE", "HSE", "HSE Dynamic", "Autobiography", "SVR"],
  "Land Rover Velar": ["S", "SE", "HSE", "R-Dynamic", "Autobiography"],
  "Lexus CT": ["SE", "Luxury", "F Sport", "Premier"],
  "Lexus ES": ["F Sport", "Premium", "Takumi"],
  "Lexus IS": ["F Sport", "Premier", "Takumi"],
  "Lexus LBX": ["Urban", "Premium", "Premium Plus", "Takumi"],
  "Lexus LC": ["Sport", "Sport+", "Convertible"],
  "Lexus NX": ["Premium", "Premium Plus", "F Sport", "Takumi"],
  "Lexus RX": ["Premium", "Premium Plus", "F Sport", "Takumi"],
  "Lexus RZ": ["Premium", "Premium Plus", "Takumi"],
  "Lexus UX": ["UX", "F Sport", "Takumi", "Premium Plus"],
  "Lotus Elan": ["Elan", "Sprint"],
  "Lotus Eletre": ["Eletre", "S", "R"],
  "Lotus Elise": ["Sport", "Sprint", "Cup 250"],
  "Lotus Emira": ["Emira", "V6", "i4"],
  "Lotus Evora": ["GT410", "GT430"],
  "Lotus Exige": ["Sport 350", "Sport 410", "Cup 430"],
  "MG Cyberster": ["Trophy", "GT"],
  "MG HS": ["Excite", "Exclusive", "Trophy"],
  "MG MG S5": ["SE", "Trophy"],
  "MG MG3": ["Excite", "Exclusive", "Trophy"],
  "MG MG4": ["SE", "Trophy", "XPower", "Long Range"],
  "MG MG5": ["Excite", "Exclusive"],
  "MG ZS": ["Excite", "Exclusive", "Trophy"],
  "Maserati Ghibli": ["GT", "Modena", "Trofeo"],
  "Maserati GranTurismo": ["Modena", "Trofeo", "Folgore"],
  "Maserati Grecale": ["GT", "Modena", "Trofeo"],
  "Maserati Levante": ["GT", "Modena", "Trofeo"],
  "Maserati MC20": ["MC20", "Cielo"],
  "Maserati Quattroporte": ["GT", "Modena", "Trofeo"],
  "Mazda CX-3": ["SE-L", "Sport Lux", "GT Sport", "Centre-Line", "Exclusive-Line"],
  "Mazda CX-30": ["SE-L", "Sport Lux", "GT Sport", "Centre-Line", "Exclusive-Line", "Homura"],
  "Mazda CX-5": ["SE-L", "Sport", "GT Sport", "Centre-Line", "Exclusive-Line", "Homura", "Takumi"],
  "Mazda MX-30": ["SE-L", "Sport Lux", "GT Sport Tech", "Centre-Line", "Exclusive-Line"],
  "Mazda MX-5": ["SE-L", "Sport", "GT Sport Tech", "Centre-Line", "Exclusive-Line", "Homura"],
  "Mazda Mazda2": ["SE-L", "Sport", "GT Sport", "Centre-Line", "Exclusive-Line", "Homura"],
  "Mazda Mazda3": ["SE-L", "Sport Lux", "GT Sport", "Centre-Line", "Exclusive-Line", "Homura"],
  "Mazda Mazda6": ["SE-L", "Sport", "GT Sport", "Centre-Line", "Exclusive-Line", "Homura"],
  "Mazda RX-8": ["RX-8", "R3", "Kuro", "Nemesis"],
  "McLaren 570S": ["570S", "Spider", "GT"],
  "McLaren 600LT": ["600LT", "Spider"],
  "McLaren 720S": ["720S", "Spider"],
  "McLaren Artura": ["Artura", "Spider"],
  "McLaren GT": ["GT"],
  "McLaren P1": ["P1", "GTR"],
  "Mercedes-Benz A-Class": ["SE", "Sport", "AMG Line", "AMG Line Premium", "A35 AMG", "A45 AMG"],
  "Mercedes-Benz AMG GT": ["GT", "GT S", "GT C", "GT R", "GT Black Series"],
  "Mercedes-Benz B-Class": ["SE", "Sport", "AMG Line"],
  "Mercedes-Benz C-Class": ["SE", "Sport", "AMG Line", "AMG Line Premium", "C43 AMG", "C63 AMG"],
  "Mercedes-Benz CLA": ["AMG Line", "AMG Line Premium", "CLA 35 AMG", "CLA 45 AMG"],
  "Mercedes-Benz CLS": ["AMG Line", "AMG Line Premium", "CLS 53 AMG"],
  "Mercedes-Benz E-Class": ["SE", "Sport", "AMG Line", "AMG Line Premium", "E53 AMG", "E63 AMG"],
  "Mercedes-Benz EQA": ["AMG Line", "AMG Line Premium"],
  "Mercedes-Benz EQB": ["AMG Line", "AMG Line Premium"],
  "Mercedes-Benz EQC": ["AMG Line", "AMG Line Premium"],
  "Mercedes-Benz G-Class": ["AMG Line", "G63 AMG", "G350d"],
  "Mercedes-Benz GLA": ["SE", "Sport", "AMG Line", "GLA 35 AMG", "GLA 45 AMG"],
  "Mercedes-Benz GLB": ["AMG Line", "AMG Line Premium", "GLB 35 AMG"],
  "Mercedes-Benz GLC": ["SE", "Sport", "AMG Line", "GLC 43 AMG", "GLC 63 AMG"],
  "Mercedes-Benz GLE": ["AMG Line", "AMG Line Premium", "GLE 53 AMG", "GLE 63 AMG"],
  "Mercedes-Benz GLS": ["AMG Line", "GLS 63 AMG", "Maybach GLS"],
  "Mercedes-Benz S-Class": ["SE", "AMG Line", "S500", "S580", "AMG S63", "Maybach"],
  "Mini Aceman": ["Classic", "Sport", "Exclusive", "JCW"],
  "Mini Clubman": ["Classic", "Sport", "Exclusive", "JCW"],
  "Mini Convertible": ["Classic", "Sport", "Exclusive", "JCW"],
  "Mini Cooper": ["Classic", "Sport", "Exclusive", "JCW", "Cooper S", "Cooper SE"],
  "Mini Countryman": ["Classic", "Sport", "Exclusive", "JCW"],
  "Mini Paceman": ["Cooper", "Cooper S", "JCW"],
  "Mitsubishi ASX": ["Verve", "Dynamic", "Exceed"],
  "Mitsubishi Colt": ["Invite", "Intense", "Instyle"],
  "Mitsubishi Eclipse Cross": ["Verve", "Design", "Exceed"],
  "Mitsubishi L200": ["4Life", "Warrior", "Barbarian", "Barbarian X"],
  "Mitsubishi Outlander": ["Juro", "Intense", "Intense+", "Exceed", "PHEV"],
  "Mitsubishi Shogun": ["SG2", "SG3", "SG4", "Barbarian"],
  "Mitsubishi Space Star": ["Verve", "Design"],
  "Nissan 370Z": ["370Z", "Nismo", "GT Edition"],
  "Nissan Ariya": ["Engage", "Advance", "Evolve", "Premiere"],
  "Nissan GT-R": ["Premium", "Nismo", "Track Edition"],
  "Nissan Juke": ["Visia", "Acenta", "N-Connecta", "Tekna", "N-Design", "Nismo"],
  "Nissan Leaf": ["Acenta", "N-Connecta", "Tekna", "e+"],
  "Nissan Micra": ["Visia", "Acenta", "N-Connecta", "Tekna", "N-Sport"],
  "Nissan Navara": ["Visia", "Acenta", "N-Connecta", "Tekna", "AT32"],
  "Nissan Note": ["Visia", "Acenta", "N-Connecta", "Tekna"],
  "Nissan Qashqai": ["Visia", "Acenta Premium", "N-Connecta", "Tekna", "Tekna+", "N-Design"],
  "Nissan Townstar": ["Acenta", "N-Connecta", "Tekna"],
  "Nissan X-Trail": ["Visia", "Acenta", "N-Connecta", "Tekna", "Tekna+"],
  "Peugeot 108": ["Active", "Allure", "Collection"],
  "Peugeot 2008": ["Active", "Allure", "GT", "GT Line", "GT Premium"],
  "Peugeot 208": ["Active", "Allure", "GT", "GT Line", "GT Premium"],
  "Peugeot 3008": ["Active", "Allure", "GT", "GT Line", "GT Premium"],
  "Peugeot 308": ["Active", "Allure", "GT", "GT Premium", "GT Line"],
  "Peugeot 5008": ["Active", "Allure", "GT", "GT Line", "GT Premium"],
  "Peugeot 508": ["Active", "Allure", "GT", "GT Line", "PSE"],
  "Peugeot Partner": ["Professional", "Asphalt"],
  "Peugeot Rifter": ["Allure", "GT"],
  "Polestar Polestar 2": ["Long range Single motor", "Long range Dual motor", "Performance"],
  "Polestar Polestar 3": ["Long range Dual motor", "Performance"],
  "Polestar Polestar 4": ["Long range Single motor", "Long range Dual motor", "Performance"],
  "Porsche 911": ["Carrera", "Carrera S", "Carrera GTS", "Turbo", "Turbo S", "GT3", "GT3 RS", "Targa"],
  "Porsche Boxster": ["Boxster", "Boxster S", "Boxster GTS", "Spyder"],
  "Porsche Cayenne": ["Cayenne", "Cayenne S", "Cayenne GTS", "Cayenne Turbo", "Turbo GT"],
  "Porsche Cayman": ["Cayman", "Cayman S", "Cayman GTS", "GT4", "GT4 RS"],
  "Porsche Macan": ["Macan", "Macan S", "Macan GTS", "Macan Turbo", "Macan T"],
  "Porsche Panamera": ["Panamera", "Panamera S", "Panamera GTS", "Turbo", "Turbo S", "Turbo S E-Hybrid"],
  "Porsche Taycan": ["Taycan", "4S", "Turbo", "Turbo S", "GTS", "Cross Turismo"],
  "Renault 4": ["Techno", "Iconic"],
  "Renault 5": ["Techno", "Iconic", "Roland-Garros"],
  "Renault Arkana": ["Techno", "RS Line", "E-Tech"],
  "Renault Austral": ["Techno", "Iconic", "Esprit Alpine"],
  "Renault Captur": ["Play", "Iconic", "Techno", "RS Line", "E-Tech"],
  "Renault Clio": ["Play", "Iconic", "Techno", "RS Line", "E-Tech"],
  "Renault Kangoo": ["Play", "Iconic"],
  "Renault Megane": ["Play", "Iconic", "Techno", "RS Line", "R.S.", "E-Tech"],
  "Renault Scenic": ["Techno", "Iconic", "Esprit Alpine"],
  "Renault Twingo": ["Play", "Iconic", "GT"],
  "Renault Zoe": ["Play", "Iconic", "GT Line", "R135"],
  "Seat Alhambra": ["SE", "SE L", "Xcellence"],
  "Seat Arona": ["SE", "SE Technology", "FR", "FR Sport", "Xcellence", "Xcellence Lux"],
  "Seat Ateca": ["SE", "SE Technology", "FR", "FR Sport", "Xcellence", "Xcellence Lux"],
  "Seat Ibiza": ["SE", "SE Technology", "FR", "FR Sport", "Xcellence", "Xcellence Lux"],
  "Seat Leon": ["SE", "SE Dynamic", "FR", "FR Sport", "Xcellence", "e-Hybrid"],
  "Seat Mii": ["S", "SE", "FR", "electric"],
  "Skoda Citigo": ["S", "SE", "SE L", "Monte Carlo"],
  "Skoda Elroq": ["SE", "SE L", "Edition", "SportLine", "vRS"],
  "Skoda Enyaq": ["Loft", "Lodge", "Lounge", "Suite", "EcoSuite", "SportLine", "vRS"],
  "Skoda Fabia": ["S", "SE", "SE L", "Monte Carlo", "Colour Edition"],
  "Skoda Kamiq": ["SE", "SE L", "Monte Carlo"],
  "Skoda Karoq": ["SE", "SE L", "SportLine", "Edition"],
  "Skoda Kodiaq": ["SE", "SE L", "SportLine", "vRS", "Laurin & Klement"],
  "Skoda Octavia": ["S", "SE", "SE L", "vRS", "Laurin & Klement", "SportLine"],
  "Skoda Scala": ["S", "SE", "SE L", "Monte Carlo"],
  "Skoda Superb": ["SE", "SE L", "SportLine", "Laurin & Klement"],
  "Smart #1": ["Pro+", "Premium", "Brabus"],
  "Smart #3": ["Pro+", "Premium", "Brabus"],
  "Smart ForFour": ["Passion", "Prime", "Brabus"],
  "Smart ForTwo": ["Passion", "Prime", "Brabus"],
  "SsangYong / KGM Actyon": ["K40"],
  "SsangYong / KGM Korando": ["ELX", "Ultimate"],
  "SsangYong / KGM Musso": ["Rhino", "Saracen"],
  "SsangYong / KGM Rexton": ["Ventura", "Ultimate"],
  "SsangYong / KGM Tivoli": ["ELX", "Ultimate"],
  "SsangYong / KGM Torres": ["K30", "K40"],
  "Subaru BRZ": ["SE", "SE Lux", "Sport"],
  "Subaru Forester": ["XE", "XT", "e-Boxer"],
  "Subaru Impreza": ["RC", "RX", "WRX", "WRX STI"],
  "Subaru Outback": ["SE", "SE Premium", "Field", "Touring"],
  "Subaru Solterra": ["Limited", "Touring"],
  "Subaru WRX": ["WRX", "WRX STI"],
  "Subaru XV": ["SE", "SE Premium"],
  "Suzuki Across": ["E-Four"],
  "Suzuki Baleno": ["SZ3", "SZ-T", "SZ5"],
  "Suzuki Ignis": ["SZ3", "SZ-T", "SZ5"],
  "Suzuki Jimny": ["SZ5", "SZ4"],
  "Suzuki S-Cross": ["Motion", "Ultra"],
  "Suzuki Swace": ["Motion", "Ultra"],
  "Suzuki Swift": ["SZ-L", "SZ-T", "SZ5", "Sport"],
  "Suzuki Vitara": ["SZ-T", "SZ5", "SZ4"],
  "Tesla Cybertruck": ["Single Motor", "Dual Motor", "Tri Motor", "Cyberbeast"],
  "Tesla Model 3": ["Standard Range Plus", "Long Range", "Performance"],
  "Tesla Model S": ["Long Range", "Plaid"],
  "Tesla Model X": ["Long Range", "Plaid"],
  "Tesla Model Y": ["Long Range", "Performance"],
  "Toyota Aygo X": ["Pure", "Edge", "Exclusive", "Air", "GR Sport"],
  "Toyota C-HR": ["Icon", "Design", "GR Sport", "Excel", "Dynamic"],
  "Toyota Camry": ["Design", "Excel"],
  "Toyota Corolla": ["Icon", "Design", "GR Sport", "Excel"],
  "Toyota GR Yaris": ["GR", "Circuit Pack", "Convenience Pack"],
  "Toyota GR86": ["GR86", "GR86 Premium"],
  "Toyota Hilux": ["Active", "Icon", "Invincible", "Invincible X", "GR Sport"],
  "Toyota Land Cruiser": ["Icon", "Invincible", "Invincible X", "Utility"],
  "Toyota Prius": ["Design", "Excel", "GR Sport"],
  "Toyota RAV4": ["Icon", "Design", "Excel", "GR Sport"],
  "Toyota Supra": ["Pro", "GR", "2.0 Pro", "3.0 Pro"],
  "Toyota Yaris": ["Active", "Icon", "Design", "GR Sport", "Excel"],
  "Toyota bZ4X": ["Pure", "Motion", "Vision", "Premiere"],
  "Vauxhall Adam": ["Jam", "Glam", "Slam", "Rocks"],
  "Vauxhall Astra": ["Design", "GS", "Ultimate", "GSe", "SRi"],
  "Vauxhall Combo": ["Design", "Energy", "Ultimate"],
  "Vauxhall Corsa": ["Design", "GS", "Ultimate", "Yes", "GS Line"],
  "Vauxhall Frontera": ["Design", "GS"],
  "Vauxhall Grandland": ["Design", "GS", "Ultimate"],
  "Vauxhall Insignia": ["Design", "SRi", "SRi VX-Line", "Elite", "Ultimate", "GSi"],
  "Vauxhall Mokka": ["Design", "GS", "Ultimate"],
  "Vauxhall Vivaro": ["Sportive", "Elite"],
  "Vauxhall Zafira": ["Design", "SRi", "Elite"],
  "Volkswagen Arteon": ["Elegance", "R-Line", "Shooting Brake R"],
  "Volkswagen Golf": ["S", "Match", "SE", "GT", "R-Line", "GTI", "GTI Clubsport", "GTD", "GTE", "R", "GTI TCR", "Edition 35", "Life", "Style"],
  "Volkswagen ID. Buzz": ["Life", "Style", "1st Edition"],
  "Volkswagen ID.3": ["Pure", "Pro", "Pro S", "Life", "Style", "Max", "GTX"],
  "Volkswagen ID.4": ["Pure", "Pro", "Life", "Style", "Max", "GTX"],
  "Volkswagen Passat": ["SE", "SEL", "R-Line", "GTE", "GT", "Elegance"],
  "Volkswagen Polo": ["S", "SE", "SEL", "R-Line", "GTI", "Match", "Life", "Style"],
  "Volkswagen T-Roc": ["S", "SE", "Design", "R-Line", "R", "Match", "Life", "Style"],
  "Volkswagen Taigo": ["Life", "Style", "R-Line"],
  "Volkswagen Tiguan": ["S", "SE", "SEL", "R-Line", "Elegance", "Life", "Match"],
  "Volkswagen Touareg": ["SE", "SEL", "R-Line", "Black Edition"],
  "Volkswagen Transporter": ["Startline", "Trendline", "Highline", "Sportline"],
  "Volkswagen Up!": ["Take Up!", "Move Up!", "High Up!", "GTI", "e-Up!"],
  "Volvo C40": ["Plus", "Ultimate", "Recharge"],
  "Volvo EX30": ["Plus", "Ultra"],
  "Volvo EX90": ["Plus", "Ultra"],
  "Volvo S60": ["Momentum", "R-Design", "Inscription", "Plus", "Ultimate", "Polestar Engineered"],
  "Volvo S90": ["Momentum", "R-Design", "Inscription", "Plus", "Ultimate"],
  "Volvo V40": ["Momentum", "R-Design", "Inscription", "Cross Country"],
  "Volvo V60": ["Momentum", "R-Design", "Inscription", "Plus", "Ultimate", "Cross Country"],
  "Volvo XC40": ["Momentum", "R-Design", "Inscription", "Plus", "Ultimate", "Recharge"],
  "Volvo XC60": ["Momentum", "R-Design", "Inscription", "Plus", "Ultimate", "Recharge", "Polestar Engineered"],
  "Volvo XC90": ["Momentum", "R-Design", "Inscription", "Plus", "Ultimate", "Recharge"],
};
const GENERIC_TRIMS = ["S", "SE", "Sport", "GT", "GT Line", "SR", "LE", "Touring", "Limited"];
// Engine types — size + fuel, e.g. "1.6 Petrol". "Other" lets the user
// type their exact engine (e.g. "1.6 EcoBoost Petrol", "2.0 TDI").
// The engine type is included in part-finder and similar-car searches
// for that car, so results are filtered to that exact engine.
const ENGINE_TYPES = [
  '0.9 Petrol', '1.0 Petrol', '1.1 Petrol', '1.2 Petrol', '1.3 Petrol',
  '1.4 Petrol', '1.5 Petrol', '1.6 Petrol', '1.8 Petrol', '2.0 Petrol',
  '2.2 Petrol', '2.3 Petrol', '2.4 Petrol', '2.5 Petrol', '2.7 Petrol',
  '2.8 Petrol', '3.0 Petrol', '3.5 Petrol', '4.0 Petrol', '5.0 Petrol',
  '1.3 Diesel', '1.5 Diesel', '1.6 Diesel', '1.9 Diesel', '2.0 Diesel',
  '2.2 Diesel', '2.3 Diesel', '2.4 Diesel', '2.5 Diesel', '2.7 Diesel',
  '3.0 Diesel',
  '1.0 Hybrid', '1.3 Hybrid', '1.5 Hybrid', '1.6 Hybrid', '1.8 Hybrid',
  '2.0 Hybrid', '2.3 Hybrid', '2.5 Hybrid', '3.5 Hybrid',
  'Electric',
];
// Forced induction — picked separately from engine size + fuel, so
// "1.6 Petrol" + "Turbo" is "1.6 Turbo Petrol" without duplicating
// every engine type. Naturally aspirated is the default and adds
// nothing to the label; Electric cars have no induction type.
const INDUCTION_TYPES = [
  'Naturally aspirated', 'Turbo', 'Twin-turbo', 'Supercharged', 'Twincharged',
];
// Full engine label, mirroring fullEngineType() in server.js: the
// induction type goes before the fuel, e.g. "1.6 Turbo Petrol".
// An engine that already says Turbo / Supercharged is left alone.
const fullEngineType = (engineType, induction) => {
  const engine = String(engineType || '').trim();
  if (!engine) return null;
  const ind = String(induction || '').trim();
  if (!ind || ind === 'Naturally aspirated') return engine;
  if (/turbo|supercharg/i.test(engine)) return engine;
  if (/^electric/i.test(engine)) return engine;
  const words = engine.split(/\s+/);
  if (words.length < 2) return engine + ' ' + ind;
  const fuel = words.pop();
  return [...words, ind, fuel].join(' ');
};
// Power label, mirroring powerLabel() in server.js: 350 -> "350 PS".
// Only ever from the PS the user entered — never invented.
const powerLabel = (ps) => {
  const n = Number(ps);
  return Number.isFinite(n) && n > 0 ? `${Math.trunc(n)} PS` : null;
};
const CURRENT_YEAR = new Date().getFullYear();
function fillSelect(sel, options, placeholder, allowOther = true) {
  sel.innerHTML = (placeholder ? `<option value="">${esc(placeholder)}</option>` : '') +
    options.map((o) => `<option>${esc(o)}</option>`).join('') +
    (allowOther ? '<option value="Other">Other…</option>' : '');
}
function setupCarForm(form) {
  const makeSel = form.elements.make, modelSel = form.elements.model, yearSel = form.elements.year;
  const engineSel = form.elements.engine_type;
  const inductionSel = form.elements.induction;
  const makeOther = form.querySelector('[name="make_other"]');
  const modelOther = form.querySelector('[name="model_other"]');
  const engineOther = form.querySelector('[name="engine_other"]');
  const trimSel = form.elements.trim;
  const trimOther = form.querySelector('[name="trim_other"]');
  fillSelect(makeSel, Object.keys(CAR_MAKES), 'Make…');
  fillSelect(yearSel, Array.from({ length: CURRENT_YEAR - 1989 }, (_, i) => String(CURRENT_YEAR - i)), 'Year…', false);
  if (engineSel) fillSelect(engineSel, ENGINE_TYPES, 'Engine type…');
  if (inductionSel) fillSelect(inductionSel, INDUCTION_TYPES, 'Turbo / induction…', false);
  const setEngine = (value) => {
    if (!engineSel) return;
    if (!value) { engineSel.value = ''; engineOther.classList.add('hidden'); }
    else if (ENGINE_TYPES.includes(value)) { engineSel.value = value; engineOther.classList.add('hidden'); engineOther.value = ''; }
    else { engineSel.value = 'Other'; engineOther.classList.remove('hidden'); engineOther.value = value; }
  };
  if (engineSel) engineSel.addEventListener('change', () => {
    const other = engineSel.value === 'Other';
    engineOther.classList.toggle('hidden', !other);
    if (!other) engineOther.value = '';
  });
  const syncModels = (make, keepModel) => {
    const models = CAR_MAKES[make] || [];
    fillSelect(modelSel, models, 'Model…');
    // Match case-insensitively: the MOT History API returns models in
    // capitals ("FIESTA"), while the dropdown lists "Fiesta".
    const exact = keepModel ? models.find((m) => m.toLowerCase() === String(keepModel).toLowerCase()) : null;
    if (exact) { modelSel.value = exact; modelOther.classList.add('hidden'); }
    else if (keepModel) { modelSel.value = 'Other'; modelOther.classList.remove('hidden'); modelOther.value = keepModel; }
    else modelOther.classList.add('hidden');
  };
  // Trim / spec: real trims for this make + model where known, the
  // generic list for anything else (including a typed-in "Other"
  // model), and no trims at all until a model is picked. Trims vary
  // by year/generation, so this is a shortlist — "Other" is always
  // there for a trim that isn't listed.
  const syncTrims = (make, model, keepTrim) => {
    if (!trimSel) return;
    if (!make || !model) { fillSelect(trimSel, [], 'Trim / spec…'); trimOther.classList.add('hidden'); return; }
    const trims = CAR_TRIMS[make + ' ' + model] || GENERIC_TRIMS;
    fillSelect(trimSel, trims, 'Trim / spec…');
    if (keepTrim && trims.includes(keepTrim)) { trimSel.value = keepTrim; trimOther.classList.add('hidden'); }
    else if (keepTrim) { trimSel.value = 'Other'; trimOther.classList.remove('hidden'); trimOther.value = keepTrim; }
    else trimOther.classList.add('hidden');
  };
  if (trimSel) trimSel.addEventListener('change', () => {
    const other = trimSel.value === 'Other';
    trimOther.classList.toggle('hidden', !other);
    if (!other) trimOther.value = '';
  });
  makeSel.addEventListener('change', () => {
    const other = makeSel.value === 'Other';
    makeOther.classList.toggle('hidden', !other);
    if (other) { fillSelect(modelSel, [], 'Model…'); modelOther.classList.remove('hidden'); syncTrims('', ''); }
    else { makeOther.value = ''; syncModels(makeSel.value); syncTrims(makeSel.value, ''); }
  });
  modelSel.addEventListener('change', () => {
    const other = modelSel.value === 'Other';
    modelOther.classList.toggle('hidden', !other);
    if (!other) modelOther.value = '';
    syncTrims(makeSel.value === 'Other' ? '' : makeSel.value, modelSel.value);
  });
  form._setEngine = setEngine;
  form._setVehicle = (car) => {
    if (CAR_MAKES[car.make]) { makeSel.value = car.make; makeOther.classList.add('hidden'); }
    else if (car.make) { makeSel.value = 'Other'; makeOther.classList.remove('hidden'); makeOther.value = car.make; }
    else makeSel.value = '';
    syncModels(CAR_MAKES[car.make] ? car.make : '', car.model || '');
    syncTrims(CAR_MAKES[car.make] ? car.make : '', car.model || '', car.trim || '');
    yearSel.value = car.year ? String(car.year) : '';
    if (car.engine_type !== undefined) setEngine(car.engine_type || '');
    if (inductionSel) inductionSel.value = (car.induction && INDUCTION_TYPES.includes(car.induction)) ? car.induction : '';
  };
  form._vehicleBody = () => {
    const make = makeSel.value === 'Other' ? (makeOther.value || '').trim() : makeSel.value;
    const model = modelSel.value === 'Other' ? (modelOther.value || '').trim() : modelSel.value;
    const engine_type = engineSel
      ? (engineSel.value === 'Other' ? (engineOther.value || '').trim() : (engineSel.value || null))
      : null;
    const induction = inductionSel ? (inductionSel.value || null) : null;
    const trim = trimSel
      ? (trimSel.value === 'Other' ? (trimOther.value || '').trim() : (trimSel.value || null))
      : null;
    const psRaw = (form.elements.power_ps ? form.elements.power_ps.value : '').trim();
    const power_ps = psRaw ? Number(psRaw) : null;
    return { make, model, year: yearSel.value ? Number(yearSel.value) : null, trim, engine_type, induction, power_ps };
  };
}

// Full label for a car, including engine type and PS when set — used for
// search queries (parts finder, similar cars) so they are filtered to
// that car's exact engine, turbo included.
const carSearchLabel = (c) => [c.year, c.make, c.model, c.trim, fullEngineType(c.engine_type, c.induction), powerLabel(c.power_ps)].filter(Boolean).join(' ');

let cars = [], parts = [], plans = [], maintenance = [], photos = [], reminders = [], selectedCarId = null;
let editingMaintId = null; // id of the maintenance record being edited, or null when adding
let serviceKitResults = [];
let currentUser = null;
let authMode = 'login'; // 'login' | 'signup'

const gbp = (pence) => pence == null ? '—' : '£' + (pence / 100).toFixed(2).replace(/\.00$/, '');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// timeoutMs (optional): aborts a request that hangs — used for the
// forgot-password call, where a bad email setup used to leave the
// request hanging until iOS Safari gave up with a bare "Load failed".
// A fetch() that never reaches the server (server down, redeploying,
// connection dropped) rejects with Safari's "Load failed" TypeError;
// show a helpful message instead of that raw browser text. A server
// error (non-OK status) still surfaces the server's own message.
async function api(path, method, body, timeoutMs) {
  const controller = timeoutMs ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  let res;
  try {
    res = await fetch(path, {
      method: method || 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller ? controller.signal : undefined,
    });
  } catch (e) {
    if (e && e.name === 'AbortError') {
      throw new Error('The request timed out — the server may have been restarting or busy. Wait a moment and try again. (If this was a password reset, check your inbox before asking again — the email may still have gone out.)');
    }
    throw new Error('Could not reach the server — check your connection and try again. If the site was just redeployed, wait a moment and try again.');
  } finally {
    if (timer) clearTimeout(timer);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || ('Request failed: ' + res.status));
  return data;
}

function showDbError(msg) {
  const el = $('#db-error');
  el.textContent = msg;
  el.classList.remove('hidden');
}

// ---- Auth ---------------------------------------------------------------
function showAuth() {
  currentUser = null;
  $('#app-view').classList.add('hidden');
  $('#share-view').classList.add('hidden');
  $('#admin-view').classList.add('hidden');
  $('#profile-view').classList.add('hidden');
  $('#groups-view').classList.add('hidden');
  $('#map-view').classList.add('hidden');
  $('#gallery-view').classList.add('hidden');
  $('#feed-view').classList.add('hidden');
  $('#forgot-view').classList.add('hidden');
  $('#reset-view').classList.add('hidden');
  $('#user-bar').classList.add('hidden');
  closeUserMenu();
  closeCommunityMenu();
  closeFeedback();
  $('#auth-view').classList.remove('hidden');
  setAuthMode(authMode);
}
function setAuthMode(mode) {
  authMode = mode;
  $('#auth-title').textContent = mode === 'signup' ? 'Create an account' : 'Log in';
  $('#auth-submit').textContent = mode === 'signup' ? 'Create account' : 'Log in';
  $('#auth-toggle').textContent = mode === 'signup'
    ? 'Already have an account? Log in'
    : 'No account yet? Create one';
  // "Keep me logged in" is a log-in choice only — new accounts stay
  // logged in for 30 days either way, so hide it when signing up.
  $('#remember-row').classList.toggle('hidden', mode !== 'login');
  // A username is required at sign-up, so the field (and its
  // permanence warning) only shows in sign-up mode — and it is only
  // `required` there, so it can never block a log-in.
  const usernameInput = $('#auth-username');
  const usernameHint = $('#auth-username-hint');
  if (usernameInput) {
    usernameInput.classList.toggle('hidden', mode !== 'signup');
    usernameInput.required = mode === 'signup';
    if (mode !== 'signup') usernameInput.value = '';
  }
  if (usernameHint) usernameHint.classList.toggle('hidden', mode !== 'signup');
  // "Forgot password?" only makes sense on the log-in form.
  const forgotRow = $('#forgot-row');
  if (forgotRow) forgotRow.classList.toggle('hidden', mode !== 'login');
  $('#auth-error').classList.add('hidden');
}
function showApp(user) {
  currentUser = user;
  $('#auth-view').classList.add('hidden');
  $('#share-view').classList.add('hidden');
  $('#admin-view').classList.add('hidden');
  $('#profile-view').classList.add('hidden');
  $('#groups-view').classList.add('hidden');
  $('#map-view').classList.add('hidden');
  $('#gallery-view').classList.add('hidden');
  $('#feed-view').classList.add('hidden');
  $('#forgot-view').classList.add('hidden');
  $('#reset-view').classList.add('hidden');
  $('#app-view').classList.remove('hidden');
  $('#user-bar').classList.remove('hidden');
  setUserIdentity(user);
  closeUserMenu();
  closeCommunityMenu();
  // The Admin link only appears for admins — everyone else never sees it.
  $('#admin-link').classList.toggle('hidden', !user.is_admin);
  // Prompt (never force) users without a username to pick one.
  const nudge = $('#username-nudge');
  if (nudge) nudge.classList.toggle('hidden', !!user.username);
  loadFollowing();
}

// Identity shown in the top bar: @username when set, otherwise the
// email. The menu still shows the user's own email (it is their own
// account). Once a username is set it is permanent: the picker is
// hidden and the username is shown as read-only text instead —
// there is no way to change it from the UI.
function setUserIdentity(user) {
  const label = user.username ? '@' + user.username : user.email;
  $('#user-email').textContent = label;
  $('#user-menu-label').textContent = label;
  const pickerRow = $('#username-picker-row');
  const setLine = $('#username-set');
  const setValue = $('#username-set-value');
  if (user.username) {
    if (pickerRow) pickerRow.classList.add('hidden');
    if (setLine) setLine.classList.remove('hidden');
    if (setValue) setValue.textContent = '@' + user.username;
  } else {
    if (pickerRow) pickerRow.classList.remove('hidden');
    if (setLine) setLine.classList.add('hidden');
    const input = $('#username-input');
    if (input) input.value = '';
  }
}

// Save a username from the account menu or the nudge banner. The
// server validates it (3–20 chars, letters/digits/underscore,
// unique, permanent once set) and returns the updated user.
// Confirm step: the first tap only warns that the username is
// permanent and asks for a second tap to confirm — the username is
// only sent to the server on the second tap. Editing the input
// resets the confirmation.
let usernameConfirmPending = false;
let usernameConfirmValue = '';
async function saveUsername(value, statusEl) {
  const username = (value || '').trim();
  if (!username) {
    if (statusEl) statusEl.textContent = 'Enter a username first.';
    return;
  }
  if (currentUser && currentUser.username) {
    if (statusEl) statusEl.textContent = 'Username is permanent once set — it can’t be changed.';
    return;
  }
  if (!usernameConfirmPending || usernameConfirmValue !== username.toLowerCase()) {
    usernameConfirmPending = true;
    usernameConfirmValue = username.toLowerCase();
    if (statusEl) statusEl.textContent = 'This is permanent — you can’t change it later. Tap Save again to confirm @' + username.toLowerCase() + '.';
    return;
  }
  usernameConfirmPending = false;
  usernameConfirmValue = '';
  try {
    const user = await api('/api/auth/profile', 'PATCH', { username });
    currentUser = user;
    setUserIdentity(user);
    const nudge = $('#username-nudge');
    if (nudge) nudge.classList.toggle('hidden', !!user.username);
    if (statusEl) statusEl.textContent = 'Username saved — you’re @' + user.username + '. This is permanent and can’t be changed.';
    loadFollowing();
  } catch (err) {
    if (statusEl) statusEl.textContent = err.message;
  }
}
$('#save-username-btn').onclick = () => saveUsername($('#username-input').value, $('#username-status'));
$('#username-nudge-save').onclick = () => saveUsername($('#username-nudge-input').value, $('#username-nudge-status'));
for (const inputId of ['#username-input', '#username-nudge-input']) {
  const input = $(inputId);
  if (input) input.addEventListener('input', () => { usernameConfirmPending = false; usernameConfirmValue = ''; });
}

// ---- Top-bar dropdown positioning ---------------------------------------
// On desktop the Community and account panels are right-anchored to
// their buttons (CSS: position:absolute; right:0), which is fine there.
// On a narrow screen the buttons are not near the viewport's right
// edge, so a right-anchored panel spills off the left — the Following
// tab was half cut off. On mobile the panels are instead fixed to the
// viewport (CSS: left:16px; right:16px), and the top is set here when
// a panel opens, just below its button.
function dropdownIsMobile() {
  return typeof window.matchMedia === 'function'
    && window.matchMedia('(max-width: 640px)').matches;
}
function positionDropdownBelow(btn, menu) {
  if (!btn || !menu) return;
  if (dropdownIsMobile()) {
    menu.style.top = (btn.getBoundingClientRect().bottom + 8) + 'px';
  } else {
    menu.style.top = '';
  }
}
function clearDropdownTop(menu) {
  if (menu) menu.style.top = '';
}
// Keep an open mobile panel under its button if the page scrolls or
// the viewport changes size; clear the inline top once back on desktop
// so the absolute desktop anchoring takes over again.
window.addEventListener('resize', () => {
  if (!dropdownIsMobile()) {
    clearDropdownTop($('#community-menu'));
    clearDropdownTop($('#user-menu'));
  }
});
window.addEventListener('scroll', () => {
  if (!dropdownIsMobile()) return;
  const cm = $('#community-menu');
  if (cm && !cm.classList.contains('hidden')) positionDropdownBelow($('#community-menu-btn'), cm);
  const um = $('#user-menu');
  if (um && !um.classList.contains('hidden')) positionDropdownBelow($('#user-menu-btn'), um);
}, { passive: true });

// ---- Top-bar account hideaway menu --------------------------------------
// The top bar shows only a small account button (signed-in email). The
// full email, Admin link (admins only) and Log out live inside a
// dropdown that opens on tap and closes on tap-away, Escape, or when
// an item inside it is chosen.
function closeUserMenu() {
  const menu = $('#user-menu');
  const btn = $('#user-menu-btn');
  if (menu) menu.classList.add('hidden');
  if (btn) btn.setAttribute('aria-expanded', 'false');
  clearDropdownTop(menu);
}
function toggleUserMenu() {
  const menu = $('#user-menu');
  const btn = $('#user-menu-btn');
  if (!menu || !btn) return;
  const opening = menu.classList.contains('hidden');
  if (opening) closeCommunityMenu();
  menu.classList.toggle('hidden', !opening);
  btn.setAttribute('aria-expanded', String(opening));
  if (opening) positionDropdownBelow(btn, menu);
  else clearDropdownTop(menu);
}
$('#user-menu-btn').onclick = (e) => {
  e.stopPropagation();
  toggleUserMenu();
};
document.addEventListener('click', (e) => {
  const wrap = document.querySelector('.user-menu-wrap');
  if (wrap && !wrap.contains(e.target)) closeUserMenu();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeUserMenu(); closeCommunityMenu(); }
});
$('#admin-link').addEventListener('click', closeUserMenu);

// ---- Top-bar Community dropdown (People tabs + Discover/Groups links) ----
// Same hideaway pattern as the account menu: a "Community" button in
// the top bar opens a dropdown. "People" is a tab row with three
// panes — Following (the list from GET /api/following), Suggested
// builds (other users' shared builds, from GET /api/suggested-builds)
// and Find a user (the username lookup). Below the panes, grouped
// link rows under "Discover" (Feed, Gallery, Photo map) and "Groups"
// (Car groups) navigate to the separate /feed, /gallery, /map and
// /groups pages (they are links, not panes, so they have no
// data-community-tab and are not bound to showCommunityTab below).
// It closes on tap-away or Escape, and when an "Open build" link is
// chosen (it opens in a new tab). Follow/unfollow and profile views
// stay inside the dropdown, so they do not close it.
function closeCommunityMenu() {
  const menu = $('#community-menu');
  const btn = $('#community-menu-btn');
  if (menu) menu.classList.add('hidden');
  if (btn) btn.setAttribute('aria-expanded', 'false');
  clearDropdownTop(menu);
}
function showCommunityTab(name) {
  const tab = name === 'lookup' ? 'lookup' : name === 'suggested' ? 'suggested' : 'following';
  document.querySelectorAll('.community-tab').forEach((b) => {
    b.classList.toggle('active', b.dataset.communityTab === tab);
  });
  const following = $('#community-pane-following');
  const suggested = $('#community-pane-suggested');
  const lookup = $('#community-pane-lookup');
  if (following) following.classList.toggle('hidden', tab !== 'following');
  if (suggested) suggested.classList.toggle('hidden', tab !== 'suggested');
  if (lookup) lookup.classList.toggle('hidden', tab !== 'lookup');
  if (tab === 'following') loadFollowing();
  if (tab === 'suggested') loadSuggested();
}
function toggleCommunityMenu() {
  const menu = $('#community-menu');
  const btn = $('#community-menu-btn');
  if (!menu || !btn) return;
  const opening = menu.classList.contains('hidden');
  if (opening) { closeUserMenu(); showCommunityTab('following'); }
  menu.classList.toggle('hidden', !opening);
  btn.setAttribute('aria-expanded', String(opening));
  if (opening) positionDropdownBelow(btn, menu);
  else clearDropdownTop(menu);
}
$('#community-menu-btn').onclick = (e) => {
  e.stopPropagation();
  toggleCommunityMenu();
};
document.addEventListener('click', (e) => {
  const wrap = document.querySelector('.community-menu-wrap');
  if (wrap && !wrap.contains(e.target)) closeCommunityMenu();
  // "Open build" links open in a new tab — close the menu behind them.
  if (e.target.closest && e.target.closest('#community-menu a[target="_blank"]')) closeCommunityMenu();
});
document.querySelectorAll('.community-tab[data-community-tab]').forEach((b) => {
  b.addEventListener('click', () => showCommunityTab(b.dataset.communityTab));
});

$('#auth-toggle').onclick = (e) => {
  e.preventDefault();
  setAuthMode(authMode === 'signup' ? 'login' : 'signup');
};

// ---- Forgot password / password reset -----------------------------------
// "Forgot password?" opens the forgot form from the log-in page. The
// server's reply is the same whether the email exists or not, so the
// message shown here never reveals whether an account exists.
// The reset page (/reset-password?token=...) is opened from the link
// in the email: its token is checked first (GET), and the form only
// shows when the link is still valid. A successful reset signs the
// user out everywhere, so they log in again with the new password.
function showForgotView() {
  $('#auth-view').classList.add('hidden');
  $('#reset-view').classList.add('hidden');
  $('#forgot-view').classList.remove('hidden');
  $('#forgot-error').classList.add('hidden');
  $('#forgot-message').classList.add('hidden');
  const input = document.querySelector('#forgot-form input[name="email"]');
  if (input) input.focus();
}
function showResetView(token) {
  currentUser = null;
  $('#app-view').classList.add('hidden');
  $('#share-view').classList.add('hidden');
  $('#admin-view').classList.add('hidden');
  $('#profile-view').classList.add('hidden');
  $('#groups-view').classList.add('hidden');
  $('#map-view').classList.add('hidden');
  $('#gallery-view').classList.add('hidden');
  $('#feed-view').classList.add('hidden');
  $('#auth-view').classList.add('hidden');
  $('#forgot-view').classList.add('hidden');
  $('#user-bar').classList.add('hidden');
  closeUserMenu();
  closeCommunityMenu();
  closeFeedback();
  $('#reset-view').classList.remove('hidden');
  const form = $('#reset-form');
  const errEl = $('#reset-error');
  const msgEl = $('#reset-message');
  errEl.classList.add('hidden');
  msgEl.classList.add('hidden');
  if (!token) {
    form.classList.add('hidden');
    errEl.textContent = 'This reset link is missing its token. Ask for a new one from “Forgot password?” on the log-in page.';
    errEl.classList.remove('hidden');
    return;
  }
  form.classList.remove('hidden');
  // Check the link is still usable before the user types a password.
  api('/api/auth/reset-password?token=' + encodeURIComponent(token))
    .then(() => {
      const input = document.querySelector('#reset-form input[name="password"]');
      if (input) input.focus();
    })
    .catch((err) => {
      form.classList.add('hidden');
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    });
}
$('#forgot-link').onclick = (e) => {
  e.preventDefault();
  showForgotView();
};
$('#forgot-back').onclick = (e) => {
  e.preventDefault();
  showAuth();
};
$('#forgot-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const errEl = $('#forgot-error');
  const msgEl = $('#forgot-message');
  errEl.classList.add('hidden');
  msgEl.classList.add('hidden');
  try {
    // 30s cap: a bad email setup must not leave this request hanging
    // until the browser gives up with a bare "Load failed".
    const data = await api('/api/auth/forgot-password', 'POST', { email: f.get('email') }, 30000);
    msgEl.textContent = data.message || 'If an account exists for that email, a password reset link has been sent.';
    msgEl.classList.remove('hidden');
    e.target.reset();
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.remove('hidden');
  }
});
$('#reset-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const errEl = $('#reset-error');
  const msgEl = $('#reset-message');
  errEl.classList.add('hidden');
  msgEl.classList.add('hidden');
  const password = String(f.get('password') || '');
  if (password !== String(f.get('confirm_password') || '')) {
    errEl.textContent = 'The two passwords don’t match.';
    errEl.classList.remove('hidden');
    return;
  }
  const token = new URLSearchParams(location.search).get('token') || '';
  try {
    const data = await api('/api/auth/reset-password', 'POST', { token, password, confirm_password: f.get('confirm_password') });
    e.target.classList.add('hidden');
    msgEl.textContent = data.message || 'Your password has been reset. You can log in with your new password now.';
    msgEl.classList.remove('hidden');
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.remove('hidden');
  }
});
$('#auth-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const body = Object.fromEntries(f.entries());
  // The "Keep me logged in" checkbox: send it as a real boolean on
  // log-in (a ticked box comes through as "on", an unticked one is
  // absent from the form data). Sign-up ignores it — new accounts
  // stay logged in for 30 days.
  if (authMode === 'login') body.remember = !!document.getElementById('remember-me').checked;
  else delete body.remember;
  $('#auth-error').classList.add('hidden');
  // Inline username check at sign-up, before the server is even
  // asked — the server re-checks (missing / invalid / taken) and
  // its error is shown in the same place if the name was taken
  // since the page loaded.
  if (authMode === 'signup') {
    const typed = String(body.username || '').trim();
    if (!/^[A-Za-z0-9_]{3,20}$/.test(typed)) {
      const el = $('#auth-error');
      el.textContent = typed
        ? 'Username must be 3–20 characters, letters, numbers and underscores only.'
        : 'Pick a username — it’s required when you create an account.';
      el.classList.remove('hidden');
      return;
    }
  }
  try {
    const user = await api(authMode === 'signup' ? '/api/auth/signup' : '/api/auth/login', 'POST', body);
    e.target.reset();
    showApp(user);
    loadCars();
  } catch (err) {
    const el = $('#auth-error');
    el.textContent = err.message;
    el.classList.remove('hidden');
  }
});
$('#logout-btn').onclick = async () => {
  try { await api('/api/auth/logout', 'POST'); } catch (e) { /* already out */ }
  cars = []; parts = []; plans = []; maintenance = []; photos = []; serviceKitResults = []; selectedCarId = null;
  closeFeedback();
  showAuth();
};

// ---- Feedback -----------------------------------------------------------
// Signed-in users only (the button lives in the top bar, inside the
// signed-in user bar, so signed-out / shared-view visitors never see
// it). Opens a small form — type (Bug / Idea / Other), message, and an
// optional contact — and saves it via POST /api/feedback. Admins see
// submitted feedback in the admin panel (loadAdmin).
function openFeedback() {
  $('#feedback-modal').classList.remove('hidden');
  $('#feedback-status').classList.add('hidden');
  const type = document.querySelector('#feedback-form select[name="type"]');
  if (type) type.focus();
}
function closeFeedback() {
  const modal = $('#feedback-modal');
  if (modal) modal.classList.add('hidden');
}
$('#feedback-btn').onclick = openFeedback;
$('#feedback-close').onclick = closeFeedback;
$('#feedback-modal').addEventListener('click', (e) => {
  if (e.target === $('#feedback-modal')) closeFeedback();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeFeedback();
});
$('#feedback-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const body = Object.fromEntries(f.entries());
  const status = $('#feedback-status');
  const submit = $('#feedback-submit');
  status.classList.add('hidden');
  submit.disabled = true;
  submit.textContent = 'Sending…';
  try {
    await api('/api/feedback', 'POST', body);
    e.target.reset();
    status.textContent = 'Thanks — your feedback has been sent.';
    status.classList.remove('hidden');
    setTimeout(closeFeedback, 1500);
  } catch (err) {
    status.textContent = err.message;
    status.classList.remove('hidden');
  } finally {
    submit.disabled = false;
    submit.textContent = 'Send feedback';
  }
});

// ---- Garage (owner) -------------------------------------------------------
async function loadCars() {
  try {
    cars = await api('/api/cars');
    $('#db-error').classList.add('hidden');
  } catch (e) {
    if (e.message.includes('Sign in')) { showAuth(); return; }
    cars = [];
    showDbError('Could not load the garage: ' + e.message);
  }
  if (!selectedCarId && cars.length) selectedCarId = cars[0].id;
  if (selectedCarId && !cars.some((c) => c.id === selectedCarId)) selectedCarId = cars.length ? cars[0].id : null;
  renderCars();
  await loadSelected();
}

function renderCars() {
  $('#car-list').innerHTML = cars.map((c) => {
    const label = [c.year, c.make, c.model, c.trim].filter(Boolean).join(' ');
    // The first photo is the cover image — shown as a thumbnail on
    // the garage button when the car has one.
    const thumb = c.cover_photo_id ? `<img class="car-thumb" src="/api/photos/${c.cover_photo_id}" alt="">` : '';
    // Comment count, only when the car has comments — the owner can
    // see them from the garage (Comments card on the car view) without
    // opening the share link.
    const commentBadge = (c.comment_count || 0) > 0 ? ` · 💬 ${c.comment_count}` : '';
    return `<button class="btn ${c.id === selectedCarId ? 'active' : ''}" data-car="${c.id}">${thumb}<span>${esc(label)}${c.registration ? ' · ' + esc(c.registration) : ''}${commentBadge}</span></button>`;
  }).join('');
  document.querySelectorAll('#car-list [data-car]').forEach((b) => {
    b.onclick = () => { selectedCarId = Number(b.dataset.car); renderCars(); loadSelected(); };
  });
  $('#empty-state').classList.toggle('hidden', cars.length > 0);
  $('#car-detail').classList.toggle('hidden', !selectedCarId);
  // Share-your-build notice: shown at the top of the garage only
  // while the user has cars but none of them shared — once they
  // share at least one build it goes away on its own, so it never
  // nags someone who already shares. No dismiss button: the
  // zero-shared-builds rule is the whole logic.
  const shareNotice = $('#share-notice');
  if (shareNotice) shareNotice.classList.toggle('hidden', !(cars.length > 0 && !cars.some((c) => c.shared)));
}

async function loadSelected() {
  if (!selectedCarId) { $('#car-detail').classList.add('hidden'); return; }
  const car = cars.find((c) => c.id === selectedCarId);
  try {
    [parts, plans, maintenance, photos, reminders] = await Promise.all([
      api(`/api/cars/${selectedCarId}/parts`),
      api(`/api/cars/${selectedCarId}/plans`),
      api(`/api/cars/${selectedCarId}/maintenance`),
      api(`/api/cars/${selectedCarId}/photos`),
      api(`/api/cars/${selectedCarId}/reminders`),
    ]);
  } catch (e) { showDbError('Could not load this car: ' + e.message); return; }

  $('#spec-title').textContent = [car.year, car.make, car.model, car.trim].filter(Boolean).join(' ');
  $('#spec-meta').textContent = [car.registration, fullEngineType(car.engine_type, car.induction), powerLabel(car.power_ps), car.colour].filter(Boolean).join(' · ');
  $('#spec-notes').textContent = car.notes || '';
  renderSharePanel(car);

  const spent = parts.filter((p) => p.status === 'fitted' || p.status === 'delivered' || p.status === 'ordered')
    .reduce((s, p) => s + (p.price_pence || 0), 0);
  const fitted = parts.filter((p) => p.status === 'fitted').length;
  const planned = plans.filter((p) => p.status !== 'Done')
    .reduce((s, p) => s + (p.est_cost_pence || 0), 0);
  const next = plans.filter((p) => p.status !== 'Done').sort((a, b) => (b.priority === 'High') - (a.priority === 'High'))[0];
  $('#total-spent').textContent = gbp(spent);
  $('#total-fitted').textContent = String(fitted);
  $('#total-planned').textContent = gbp(planned);
  $('#total-next').textContent = next ? next.title : '—';

  // Plan options in the part form
  const planSelect = document.querySelector('#add-part-form select[name="plan_id"]');
  planSelect.innerHTML = '<option value="">Link to a plan…</option>' +
    plans.map((p) => `<option value="${p.id}">${esc(p.title)}</option>`).join('');

  renderParts();
  renderPlans();
  renderMaintenance();
  renderReminders();
  renderReminderSummary();
  renderPhotos();
  renderGarageComments(car);
  applyCarCollapses();
  // Service-kit results are per car — clear them when the car changes.
  serviceKitResults = [];
  const kitBox = $('#service-kit-results');
  if (kitBox) kitBox.innerHTML = '';
  renderFinderChips();
  renderSimilarCars();
}

// ---- Build photos (owner) -------------------------------------------------
// Gallery on the car view: thumbnails, tap to view larger in the
// lightbox, delete and edit caption for the owner. Uploads are
// resized in the browser first (max 1600px on the long edge, JPEG
// quality 0.82) so a phone photo stays small in the database; the
// server still enforces the 5 MB / 10-photo limits and checks the
// file type from its magic bytes.
function openPhotoLightbox(url, caption) {
  const box = $('#photo-lightbox');
  const img = $('#photo-lightbox-img');
  if (!box || !img) { window.open(url, '_blank'); return; }
  img.src = url;
  $('#photo-lightbox-caption').textContent = caption || '';
  const meta = $('#photo-lightbox-meta');
  if (meta) meta.textContent = '';
  const actions = $('#photo-lightbox-actions');
  if (actions) actions.innerHTML = '';
  box.classList.remove('hidden');
}
function closePhotoLightbox() {
  const box = $('#photo-lightbox');
  if (box) box.classList.add('hidden');
  const img = $('#photo-lightbox-img');
  if (img) img.removeAttribute('src');
}
$('#photo-lightbox-close').onclick = closePhotoLightbox;
$('#photo-lightbox').addEventListener('click', (e) => { if (e.target === $('#photo-lightbox')) closePhotoLightbox(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePhotoLightbox(); });

function renderPhotos() {
  const gallery = $('#photo-gallery');
  const count = $('#photo-count');
  if (!gallery) return;
  if (count) count.textContent = photos.length ? `${photos.length} of 10 photos` : 'No photos yet';
  gallery.innerHTML = photos.length ? photos.map((p) => `
    <figure class="photo-item">
      <img src="${esc(p.url)}" alt="${esc(p.caption || 'Build photo')}" data-photo="${p.id}" loading="lazy">
      ${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ''}
      <div class="photo-actions">
        <button class="btn small" data-photo-caption="${p.id}" type="button">Edit caption</button>
        <button class="btn small danger" data-photo-del="${p.id}" type="button">Delete</button>
      </div>
    </figure>`).join('') : '<p class="muted">No photos yet — add one below.</p>';
  gallery.querySelectorAll('[data-photo]').forEach((img) => {
    img.onclick = () => {
      const p = photos.find((x) => x.id === Number(img.dataset.photo));
      openPhotoLightbox(img.src, p ? p.caption : '');
    };
  });
  gallery.querySelectorAll('[data-photo-del]').forEach((b) => {
    b.onclick = async () => {
      if (!confirm('Delete this photo? This can’t be undone.')) return;
      try { await api('/api/photos/' + b.dataset.photoDel, 'DELETE'); await loadSelected(); loadCars(); }
      catch (e) { alert(e.message); }
    };
  });
  gallery.querySelectorAll('[data-photo-caption]').forEach((b) => {
    b.onclick = async () => {
      const p = photos.find((x) => x.id === Number(b.dataset.photoCaption));
      const caption = prompt('Caption for this photo (leave blank for none):', p ? p.caption || '' : '');
      if (caption === null) return;
      try { await api('/api/photos/' + b.dataset.photoCaption, 'PATCH', { caption }); await loadSelected(); }
      catch (e) { alert(e.message); }
    };
  });
}

// Resizes an image file in the browser to at most 1600px on the long
// edge and returns a data URL. Falls back to the original file (as a
// data URL) if the browser cannot decode it — the server still
// validates type and size.
function fileToResizedDataUrl(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve(null);
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(reader.result);
      img.onload = () => {
        const max = 1600;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        const outType = file.type === 'image/png' ? 'image/png' : file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
        canvas.toBlob((blob) => {
          if (!blob) { resolve(reader.result); return; }
          const r2 = new FileReader();
          r2.onload = () => resolve(r2.result);
          r2.onerror = () => resolve(reader.result);
          r2.readAsDataURL(blob);
        }, outType, 0.82);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

$('#photo-upload-btn').onclick = async () => {
  const input = $('#photo-input');
  const status = $('#photo-status');
  const caption = ($('#photo-caption').value || '').trim();
  const files = [...(input.files || [])];
  if (!files.length) { status.textContent = 'Choose a photo first.'; return; }
  if (photos.length + files.length > 10) {
    status.textContent = `That would take this build over 10 photos — it has ${photos.length} already.`;
    return;
  }
  status.textContent = 'Uploading…';
  let done = 0;
  for (const file of files) {
    try {
      const data = await fileToResizedDataUrl(file);
      if (!data) throw new Error('That photo could not be read.');
      await api(`/api/cars/${selectedCarId}/photos`, 'POST', { data, filename: file.name, caption });
      done++;
    } catch (e) {
      status.textContent = `Uploaded ${done} of ${files.length} — stopped on "${file.name}": ${e.message}`;
      input.value = '';
      await loadSelected(); loadCars();
      return;
    }
  }
  status.textContent = done === 1 ? 'Photo added.' : `${done} photos added.`;
  $('#photo-caption').value = '';
  input.value = '';
  await loadSelected(); loadCars();
};

// ---- Following (signed-in user) -----------------------------------------
// Builds the user follows, from GET /api/following — only cars that
// are still shared appear (unsharing removes a build from this list).
// The list shows @username only, never the owner's email, and each
// entry links to the read-only shared build with an Unfollow button.
async function loadFollowing() {
  const box = $('#following-list');
  if (!box) return;
  try {
    const list = await api('/api/following');
    if (!list.length) {
      box.innerHTML = '<p class="muted">You’re not following any builds yet — open a shared build from its link and tap Follow.</p>';
      return;
    }
    box.innerHTML = list.map((f) => {
      const title = [f.year, f.make, f.model, f.trim].filter(Boolean).join(' ');
      const owner = f.owner_username ? '@' + f.owner_username : 'a Car Mods user';
      const latest = f.latest_activity ? new Date(f.latest_activity).toLocaleDateString('en-GB') : null;
      return `<div class="part">
        <div class="row between"><h4>${f.cover_photo_id ? `<img class="car-thumb" src="/api/photos/${f.cover_photo_id}" alt=""> ` : ''}${esc(title)}</h4><span>${f.fitted_count} fitted · ${f.parts_count} parts</span></div>
        <div class="meta">Built by ${esc(owner)}${f.engine_type ? ' · ' + esc(fullEngineType(f.engine_type, f.induction)) : ''}${f.power_ps ? ' · ' + esc(powerLabel(f.power_ps)) : ''}${latest ? ' · last updated ' + esc(latest) : ''}</div>
        <div class="row">
          <a class="btn small primary" href="${esc(f.share_path)}" target="_blank" rel="noopener">Open build</a>
          <button class="btn small danger" data-unfollow="${f.id}">Unfollow</button>
        </div>
      </div>`;
    }).join('');
    box.querySelectorAll('[data-unfollow]').forEach((b) => {
      b.onclick = async () => {
        try { await api('/api/follows/' + b.dataset.unfollow, 'DELETE'); loadFollowing(); }
        catch (e) { alert(e.message); }
      };
    });
  } catch (e) {
    box.innerHTML = `<p class="muted">Following could not be loaded just now (${esc(e.message)}).</p>`;
  }
}

// ---- Suggested builds (signed-in user) --------------------------------
// Other users' shared builds, from GET /api/suggested-builds —
// most-followed first, then most recently updated, capped at 20 by
// the server. The viewer's own cars and unshared cars never appear
// (the server excludes them), and only @username is shown, never
// the owner's email. Each card has an Open build link and a
// Follow / Unfollow button using the same /api/follows endpoints
// as the share-link Follow button.
async function loadSuggested() {
  const box = $('#suggested-list');
  if (!box) return;
  try {
    const list = await api('/api/suggested-builds');
    if (!list.length) {
      box.innerHTML = '<p class="muted">No suggested builds yet — share a build to be discovered here. Only builds the owner has shared appear here.</p>';
      return;
    }
    box.innerHTML = list.map((b) => {
      const title = [b.year, b.make, b.model, b.trim].filter(Boolean).join(' ');
      const owner = b.owner_username ? '@' + b.owner_username : 'a Car Mods user';
      return `<div class="part">
        <div class="row between"><h4>${b.cover_photo_id ? `<img class="car-thumb" src="/api/photos/${b.cover_photo_id}" alt=""> ` : ''}${esc(title)}</h4><span>${b.fitted_count} fitted · ${b.parts_count} parts</span></div>
        <div class="meta">Built by ${esc(owner)}${b.engine_type ? ' · ' + esc(fullEngineType(b.engine_type, b.induction)) : ''}${b.power_ps ? ' · ' + esc(powerLabel(b.power_ps)) : ''}${b.colour ? ' · ' + esc(b.colour) : ''}</div>
        <div class="meta">👥 <span data-suggested-follower-count="${b.id}">${b.follower_count}</span> follower${b.follower_count === 1 ? '' : 's'}</div>
        <div class="row">
          <a class="btn small primary" href="${esc(b.share_path)}" target="_blank" rel="noopener">Open build</a>
          <button class="btn small" data-suggested-follow="${b.id}" type="button">${b.following ? '✓ Following — tap to unfollow' : 'Follow this build'}</button>
        </div>
      </div>`;
    }).join('');
    box.querySelectorAll('[data-suggested-follow]').forEach((btn) => {
      btn.onclick = async () => {
        const carId = btn.dataset.suggestedFollow;
        const isFollowing = btn.textContent.includes('Following');
        try {
          const result = isFollowing
            ? await api('/api/follows/' + carId, 'DELETE')
            : await api('/api/follows/' + carId, 'POST');
          btn.textContent = result.following ? '✓ Following — tap to unfollow' : 'Follow this build';
          const countEl = box.querySelector(`[data-suggested-follower-count="${carId}"]`);
          if (countEl) countEl.textContent = String(result.follower_count);
          loadFollowing();
        } catch (e) { alert(e.message); }
      };
    });
  } catch (e) {
    box.innerHTML = `<p class="muted">Suggested builds could not be loaded just now (${esc(e.message)}).</p>`;
  }
}

// ---- Feed (/feed, a separate page) --------------------------------------
// News feed for the builds the viewer follows, from GET /api/feed —
// newest first, last 90 days, capped at 50 by the server. Only
// builds that are still shared appear, and the viewer's own cars
// never do (the server excludes them). Each item links to the
// read-only shared build. Only @usernames are shown, never emails.
function showFeedView(user) {
  currentUser = user;
  $('#auth-view').classList.add('hidden');
  $('#share-view').classList.add('hidden');
  $('#admin-view').classList.add('hidden');
  $('#app-view').classList.add('hidden');
  $('#profile-view').classList.add('hidden');
  $('#groups-view').classList.add('hidden');
  $('#map-view').classList.add('hidden');
  $('#gallery-view').classList.add('hidden');
  $('#feed-view').classList.remove('hidden');
  $('#user-bar').classList.remove('hidden');
  setUserIdentity(user);
  closeUserMenu();
  closeCommunityMenu();
  $('#admin-link').classList.toggle('hidden', !user.is_admin);
  loadFeed();
}

function feedHeadline(item) {
  const owner = item.owner_username ? '@' + item.owner_username : 'a Car Mods user';
  const actor = item.actor_username ? '@' + item.actor_username : 'a Car Mods user';
  const name = item.title ? ' — ' + item.title : '';
  if (item.kind === 'part_added') return `${owner} added a part${name}${item.price_pence == null ? '' : ' (' + gbp(item.price_pence) + ')'}`;
  if (item.kind === 'part_fitted') return `${owner} fitted a part${name}${item.price_pence == null ? '' : ' (' + gbp(item.price_pence) + ')'}`;
  if (item.kind === 'plan_added') return `${owner} added a mod plan${name}${item.price_pence == null ? '' : ' (est. ' + gbp(item.price_pence) + ')'}`;
  if (item.kind === 'photo_added') return `${owner} added a photo${item.title ? ' — “' + item.title + '”' : ''}`;
  if (item.kind === 'comment') {
    const excerpt = (item.detail || '').trim();
    const short = excerpt.length > 160 ? excerpt.slice(0, 160) + '…' : excerpt;
    // A comment on your own build reads as your own comment, not
    // "@you commented on @you's build".
    return actor === owner
      ? `${owner} commented on their own build: “${short}”`
      : `${actor} commented on ${owner}’s build: “${short}”`;
  }
  return `${owner} updated a part${name}`;
}

// One feed item as a line inside its person/build group — the owner
// is in the group header, so the line starts with the action, not
// with "@owner" again. Comments keep their actor, since the
// commenter may not be the build owner.
function feedItemLine(item) {
  const actor = item.actor_username ? '@' + item.actor_username : 'a Car Mods user';
  const owner = item.owner_username ? '@' + item.owner_username : 'a Car Mods user';
  const name = item.title ? ' — ' + item.title : '';
  if (item.kind === 'part_added') return `Added a part${name}${item.price_pence == null ? '' : ' (' + gbp(item.price_pence) + ')'}`;
  if (item.kind === 'part_fitted') return `Fitted a part${name}${item.price_pence == null ? '' : ' (' + gbp(item.price_pence) + ')'}`;
  if (item.kind === 'plan_added') return `Added a mod plan${name}${item.price_pence == null ? '' : ' (est. ' + gbp(item.price_pence) + ')'}`;
  if (item.kind === 'photo_added') return `Added a photo${item.title ? ' — “' + item.title + '”' : ''}`;
  if (item.kind === 'comment') {
    const excerpt = (item.detail || '').trim();
    const short = excerpt.length > 160 ? excerpt.slice(0, 160) + '…' : excerpt;
    return actor === owner ? `Commented: “${short}”` : `${actor} commented: “${short}”`;
  }
  return `Updated a part${name}`;
}

// Which feed groups are expanded, remembered in localStorage as an
// array of car ids. No saved state yet → expand only the newest
// group, so the feed opens as a short list of people/builds with
// the latest activity visible.
const FEED_EXPANDED_KEY = 'car-mods-feed-expanded';
function loadFeedExpanded() {
  try {
    const parsed = JSON.parse(localStorage.getItem(FEED_EXPANDED_KEY) || 'null');
    return Array.isArray(parsed) ? parsed.map(String) : null;
  } catch (e) { return null; }
}
function saveFeedExpanded(ids) {
  try { localStorage.setItem(FEED_EXPANDED_KEY, JSON.stringify(ids)); } catch (e) { /* private mode — expanding still works for this visit */ }
}
function feedWhen(at) {
  return at ? new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
}

async function loadFeed() {
  const box = $('#feed-list');
  const err = $('#feed-error');
  if (!box) return;
  if (err) err.classList.add('hidden');
  box.innerHTML = '<p class="muted">Loading…</p>';
  try {
    const list = await api('/api/feed');
    if (!list.length) {
      box.innerHTML = '<p class="muted">Nothing here yet — follow a shared build and its updates will show up here.</p><div class="row"><button id="feed-browse-suggested" class="btn primary" type="button">Browse Suggested builds</button></div>';
      const btn = $('#feed-browse-suggested');
      // Stop the click bubbling to the document tap-away handler,
      // which closes the Community menu on any click outside it —
      // without this the menu would open and close again at once.
      if (btn) btn.onclick = (e) => { e.stopPropagation(); toggleCommunityMenu(); showCommunityTab('suggested'); };
      return;
    }
    // Group the items by person + build (owner + car), keeping the
    // server's newest-first order both between groups (by each
    // group's latest item) and within each group.
    const groups = [];
    const byCar = new Map();
    list.forEach((item) => {
      const key = String(item.car_id || item.share_path || item.car_title);
      if (!byCar.has(key)) {
        const group = { key, carId: item.car_id, owner: item.owner_username ? '@' + item.owner_username : 'a Car Mods user', carTitle: item.car_title || 'A build', sharePath: item.share_path, items: [] };
        byCar.set(key, group);
        groups.push(group);
      }
      byCar.get(key).items.push(item);
    });
    const saved = loadFeedExpanded();
    const expanded = new Set(saved === null ? (groups[0] ? [groups[0].key] : []) : saved);
    box.innerHTML = groups.map((group) => {
      const isOpen = expanded.has(group.key);
      const latest = group.items[0];
      const count = group.items.length;
      return `<div class="part collapsible${isOpen ? '' : ' collapsed'}" data-feed-group="${esc(group.key)}">
        <div class="row between collapse-head">
          <button class="collapse-toggle" type="button" data-feed-toggle="${esc(group.key)}" aria-expanded="${isOpen ? 'true' : 'false'}"><span class="collapse-chevron">▾</span><span class="feed-group-title"><span class="collapse-title">${esc(group.owner)} — ${esc(group.carTitle)}</span><span class="meta">${count} update${count === 1 ? '' : 's'} · latest ${esc(feedWhen(latest.activity_at))}</span></span></button>
          <a class="btn small primary" href="${esc(group.sharePath)}" target="_blank" rel="noopener">Open build</a>
        </div>
        <div class="collapse-body">${group.items.map((item) => `<div class="feed-item">${item.photo_id ? `<img class="car-thumb" src="/api/photos/${item.photo_id}" alt=""> ` : ''}<strong>${esc(feedItemLine(item))}</strong><div class="meta">${esc(feedWhen(item.activity_at))}</div></div>`).join('')}</div>
      </div>`;
    }).join('');
    box.querySelectorAll('[data-feed-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('[data-feed-group]');
        if (!card) return;
        const isOpen = !card.classList.contains('collapsed');
        card.classList.toggle('collapsed', isOpen);
        btn.setAttribute('aria-expanded', String(!isOpen));
        const next = new Set(expanded);
        if (isOpen) next.delete(card.dataset.feedGroup); else next.add(card.dataset.feedGroup);
        expanded.clear();
        next.forEach((k) => expanded.add(k));
        saveFeedExpanded([...expanded]);
      });
    });
  } catch (e) {
    box.innerHTML = `<p class="muted">Your feed could not be loaded just now (${esc(e.message)}).</p>`;
  }
}

// ---- Car groups (/groups, a separate page) ------------------------------
// Groups are a separate page, not another Community dropdown tab:
// the Community dropdown has a "Car groups" link row under the
// "Groups" heading that navigates to /groups. The page lists every group (member count, shared-build
// count, whether you are a member), lets you create a group — the
// creator joins automatically — and lets you open a group to see its
// members as @usernames only (never emails) and the shared builds of
// its members. Only cars the owner currently shares appear; a
// member's private/unshared cars never do, and unsharing a car
// removes it from the group at once. Leaving a group never deletes
// it, even if you created it — only the admin (creator) can delete
// a group, from the danger zone at the bottom of the group page,
// which needs a second tap to confirm. No groups are seeded: with none yet,
// the page invites you to create the first one.
let currentGroupId = null;
let currentGroup = null; // group detail just loaded (for admin checks on meets)
let groupMeets = []; // meets for the open group, as returned by the API
let editingMeetId = null; // id of the meet being edited, or null when posting a new one
let groupAnnouncements = []; // general announcements for the open group, as returned by the API
let editingAnnouncementId = null; // id of the announcement being edited, or null when posting a new one
let groupDeleteArmed = false; // delete button needs a second tap to confirm
let groupDeleteArmTimer = null;

function showGroupsView(user, groupId) {
  currentUser = user;
  $('#auth-view').classList.add('hidden');
  $('#share-view').classList.add('hidden');
  $('#admin-view').classList.add('hidden');
  $('#app-view').classList.add('hidden');
  $('#profile-view').classList.add('hidden');
  $('#map-view').classList.add('hidden');
  $('#gallery-view').classList.add('hidden');
  $('#feed-view').classList.add('hidden');
  $('#groups-view').classList.remove('hidden');
  $('#user-bar').classList.remove('hidden');
  setUserIdentity(user);
  closeUserMenu();
  closeCommunityMenu();
  $('#admin-link').classList.toggle('hidden', !user.is_admin);
  if (groupId) loadGroupDetail(groupId);
  else showGroupsList();
}

function showGroupsList() {
  currentGroupId = null;
  currentGroup = null;
  editingMeetId = null;
  $('#groups-list-view').classList.remove('hidden');
  $('#group-detail-view').classList.add('hidden');
  loadGroups();
}

async function loadGroups() {
  const box = $('#groups-list');
  const err = $('#groups-error');
  if (!box) return;
  if (err) err.classList.add('hidden');
  box.innerHTML = '<p class="muted">Loading…</p>';
  try {
    const list = await api('/api/groups');
    if (!list.length) {
      box.innerHTML = '<p class="muted">No groups yet — create the first one below. Try “Fiesta ST Owners” or “Golf GTI”.</p>';
      return;
    }
    box.innerHTML = list.map((g) => `
      <div class="part">
        <div class="row between"><h4>${esc(g.name)}</h4><span>${g.member_count} member${g.member_count === 1 ? '' : 's'} · ${g.shared_builds_count} shared build${g.shared_builds_count === 1 ? '' : 's'}</span></div>
        ${g.description ? `<div class="meta">${esc(g.description)}</div>` : ''}
        <div class="meta">Created by ${g.created_by_username ? '@' + esc(g.created_by_username) : 'a Car Mods user'}${g.is_member ? ' · You’re a member' : ''}</div>
        <div class="row">
          <button class="btn small primary" data-open-group="${g.id}" type="button">Open group</button>
          ${g.is_member
            ? `<button class="btn small danger" data-group-leave="${g.id}" type="button">Leave group</button>`
            : `<button class="btn small" data-group-join="${g.id}" type="button">Join group</button>`}
        </div>
      </div>`).join('');
    box.querySelectorAll('[data-open-group]').forEach((b) => {
      b.onclick = () => { history.pushState(null, '', '/groups/' + b.dataset.openGroup); loadGroupDetail(Number(b.dataset.openGroup)); };
    });
    box.querySelectorAll('[data-group-join]').forEach((b) => {
      b.onclick = async () => {
        try { await api('/api/groups/' + b.dataset.groupJoin + '/join', 'POST'); loadGroups(); }
        catch (e) { alert(e.message); }
      };
    });
    box.querySelectorAll('[data-group-leave]').forEach((b) => {
      b.onclick = async () => {
        try { await api('/api/groups/' + b.dataset.groupLeave + '/leave', 'POST'); loadGroups(); }
        catch (e) { alert(e.message); }
      };
    });
  } catch (e) {
    box.innerHTML = `<p class="muted">Groups could not be loaded just now (${esc(e.message)}).</p>`;
  }
}

async function loadGroupDetail(groupId) {
  currentGroupId = groupId;
  $('#groups-list-view').classList.add('hidden');
  $('#group-detail-view').classList.remove('hidden');
  const status = $('#group-detail-status');
  if (status) status.textContent = '';
  try {
    const g = await api('/api/groups/' + groupId);
    $('#group-detail-name').textContent = g.name;
    $('#group-detail-meta').textContent =
      (g.description ? g.description + ' · ' : '')
      + `${g.member_count} member${g.member_count === 1 ? '' : 's'} · ${g.shared_builds.length} shared build${g.shared_builds.length === 1 ? '' : 's'}`
      + (g.created_by_username ? ` · Created by @${g.created_by_username}` : '');
    const joinBtn = $('#group-join-btn');
    const leaveBtn = $('#group-leave-btn');
    if (joinBtn) joinBtn.classList.toggle('hidden', !!g.is_member);
    if (leaveBtn) leaveBtn.classList.toggle('hidden', !g.is_member);
    const membersBox = $('#group-members');
    membersBox.innerHTML = g.members.length
      ? g.members.map((m) => {
          const joined = m.joined_at ? new Date(m.joined_at).toLocaleDateString('en-GB') : null;
          return `<div class="part"><div class="row between"><h4>${m.username ? '@' + esc(m.username) : 'A Car Mods user'}${m.is_admin ? ' <span class="admin-badge">Admin</span>' : ''}</h4><span>${joined ? 'Joined ' + esc(joined) : ''}</span></div></div>`;
        }).join('')
      : '<p class="muted">No members yet.</p>';
    // Announcements: the post form is only for the group admin
    // (the creator). Everyone signed in can see them, members and
    // non-members alike, newest first.
    currentGroup = g;
    editingAnnouncementId = null;
    const announcementForm = $('#post-announcement-form');
    if (announcementForm) {
      announcementForm.classList.toggle('hidden', !g.is_group_admin);
      announcementForm.reset();
    }
    const postAnnouncementBtn = $('#post-announcement-btn');
    if (postAnnouncementBtn) postAnnouncementBtn.textContent = 'Post announcement';
    const cancelAnnouncementEditBtn = $('#cancel-announcement-edit-btn');
    if (cancelAnnouncementEditBtn) cancelAnnouncementEditBtn.classList.add('hidden');
    const announcementStatus = $('#announcement-status');
    if (announcementStatus) announcementStatus.textContent = '';
    loadAnnouncements(groupId);
    // Meets: the post form is only for the group admin (the creator).
    // Everyone signed in can see the announcements, members and
    // non-members alike.
    editingMeetId = null;
    const meetForm = $('#post-meet-form');
    if (meetForm) {
      meetForm.classList.toggle('hidden', !g.is_group_admin);
      meetForm.reset();
    }
    const postBtn = $('#post-meet-btn');
    if (postBtn) postBtn.textContent = 'Post meet';
    const cancelEditBtn = $('#cancel-meet-edit-btn');
    if (cancelEditBtn) cancelEditBtn.classList.add('hidden');
    const meetStatus = $('#meet-status');
    if (meetStatus) meetStatus.textContent = '';
    // Delete group: danger zone at the bottom of the group page,
    // admin (creator) only. The button needs a second tap to confirm.
    const dangerZone = $('#group-danger-zone');
    if (dangerZone) dangerZone.classList.toggle('hidden', !g.is_group_admin);
    resetGroupDeleteArm();
    loadMeets(groupId);
    const buildsBox = $('#group-builds');
    if (!g.shared_builds.length) {
      buildsBox.innerHTML = '<p class="muted">No shared builds in this group yet — share a build to show it here. Only builds the owner has shared appear here.</p>';
    } else {
      buildsBox.innerHTML = g.shared_builds.map((b) => {
        const title = [b.year, b.make, b.model, b.trim].filter(Boolean).join(' ');
        const owner = b.owner_username ? '@' + b.owner_username : 'a Car Mods user';
        return `<div class="part">
          <div class="row between"><h4>${b.cover_photo_id ? `<img class="car-thumb" src="/api/photos/${b.cover_photo_id}" alt=""> ` : ''}${esc(title)}</h4><span>${b.fitted_count} fitted · ${b.parts_count} parts</span></div>
          <div class="meta">Built by ${esc(owner)}${b.engine_type ? ' · ' + esc(fullEngineType(b.engine_type, b.induction)) : ''}${b.power_ps ? ' · ' + esc(powerLabel(b.power_ps)) : ''}${b.colour ? ' · ' + esc(b.colour) : ''}</div>
          <div class="meta">👥 <span data-group-follower-count="${b.id}">${b.follower_count}</span> follower${b.follower_count === 1 ? '' : 's'}</div>
          <div class="row">
            <a class="btn small primary" href="${esc(b.share_path)}" target="_blank" rel="noopener">Open build</a>
            <button class="btn small" data-group-follow="${b.id}" type="button">${b.following ? '✓ Following — tap to unfollow' : 'Follow this build'}</button>
          </div>
        </div>`;
      }).join('');
      buildsBox.querySelectorAll('[data-group-follow]').forEach((btn) => {
        btn.onclick = async () => {
          const carId = btn.dataset.groupFollow;
          const isFollowing = btn.textContent.includes('Following');
          try {
            const result = isFollowing
              ? await api('/api/follows/' + carId, 'DELETE')
              : await api('/api/follows/' + carId, 'POST');
            btn.textContent = result.following ? '✓ Following — tap to unfollow' : 'Follow this build';
            const countEl = buildsBox.querySelector(`[data-group-follower-count="${carId}"]`);
            if (countEl) countEl.textContent = String(result.follower_count);
            loadFollowing();
          } catch (e) { alert(e.message); }
        };
      });
    }
  } catch (e) {
    const err = $('#groups-error');
    if (err) { err.textContent = e.message; err.classList.remove('hidden'); }
    showGroupsList();
  }
}

// ---- Group meets (meet announcements, admin only to post) ----------
// The group admin is the group's creator — the server enforces that,
// this page only decides whether to show the post form and the
// Edit/Delete buttons. Meets come back upcoming first (soonest
// first), then past meets, most recent past first; past meets are
// shown greyed out with a "Past" tag.
function formatMeetDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}
// An ISO date as the value for a datetime-local input (local time,
// "2026-12-20T14:30") — used to pre-fill the form when editing.
function toDatetimeLocal(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

async function loadMeets(groupId) {
  const box = $('#group-meets');
  if (!box) return;
  box.innerHTML = '<p class="muted">Loading…</p>';
  try {
    const meets = await api('/api/groups/' + groupId + '/meets');
    groupMeets = meets;
    if (!meets.length) {
      box.innerHTML = '<p class="muted">No meets announced yet.</p>';
      return;
    }
    const now = Date.now();
    box.innerHTML = meets.map((m) => {
      const past = new Date(m.meet_at).getTime() < now;
      const counts = m.rsvp_counts || { going: 0, maybe: 0, cant: 0 };
      const goingNames = (m.going_usernames || []).map((u) => '@' + u);
      const myRsvp = m.my_rsvp || null;
      const rsvpBtn = (status, label) => `<button class="btn small rsvp-btn${myRsvp === status ? ' active' : ''}" data-meet-rsvp="${m.id}" data-rsvp-status="${status}" type="button" ${past ? 'disabled' : ''}>${label}</button>`;
      return `<div class="part meet-card${past ? ' meet-past' : ''}">
        <div class="row between"><h4>${esc(m.title)}</h4><span>${past ? 'Past' : 'Upcoming'}</span></div>
        <div class="meta">📅 ${esc(formatMeetDate(m.meet_at))}</div>
        <div class="meta">📍 ${esc(m.location)}</div>
        ${m.description ? `<div class="meta">${esc(m.description)}</div>` : ''}
        <div class="meta">Posted by ${m.posted_by_username ? '@' + esc(m.posted_by_username) : 'a Car Mods user'}</div>
        <div class="meta">👥 ${counts.going} going · ${counts.maybe} maybe · ${counts.cant} can’t make it</div>
        ${goingNames.length ? `<div class="meta">Going: ${esc(goingNames.join(', '))}</div>` : ''}
        ${past ? '<div class="meta">RSVPs are closed for this meet.</div>' : `<div class="row rsvp-row">
          ${rsvpBtn('going', 'Going')}
          ${rsvpBtn('maybe', 'Maybe')}
          ${rsvpBtn('cant', 'Can’t make it')}
        </div>`}
        ${currentGroup && currentGroup.is_group_admin ? `<div class="row">
          <button class="btn small" data-meet-edit="${m.id}" type="button">Edit</button>
          <button class="btn small danger" data-meet-delete="${m.id}" type="button">Delete</button>
        </div>` : ''}
      </div>`;
    }).join('');
    box.querySelectorAll('[data-meet-rsvp]').forEach((btn) => {
      btn.onclick = async () => {
        const meetId = Number(btn.dataset.meetRsvp);
        const status = btn.dataset.rsvpStatus;
        const meet = groupMeets.find((m) => m.id === meetId);
        if (!meet) return;
        try {
          // Tapping the answer you already picked clears it;
          // tapping another one switches to it.
          if (meet.my_rsvp === status) {
            await api('/api/groups/' + groupId + '/meets/' + meetId + '/rsvp', 'DELETE');
          } else {
            await api('/api/groups/' + groupId + '/meets/' + meetId + '/rsvp', 'POST', { status });
          }
          loadMeets(groupId);
        } catch (e) { alert(e.message); }
      };
    });
    box.querySelectorAll('[data-meet-edit]').forEach((btn) => {
      btn.onclick = () => {
        const meet = groupMeets.find((m) => m.id === Number(btn.dataset.meetEdit));
        if (!meet) return;
        editingMeetId = meet.id;
        $('#meet-title-input').value = meet.title;
        $('#meet-when-input').value = toDatetimeLocal(meet.meet_at);
        $('#meet-location-input').value = meet.location;
        $('#meet-desc-input').value = meet.description || '';
        const postBtn = $('#post-meet-btn');
        if (postBtn) postBtn.textContent = 'Save changes';
        const cancelBtn = $('#cancel-meet-edit-btn');
        if (cancelBtn) cancelBtn.classList.remove('hidden');
        const status = $('#meet-status');
        if (status) status.textContent = 'Editing “' + meet.title + '” — save to keep your changes.';
        $('#post-meet-form').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      };
    });
    box.querySelectorAll('[data-meet-delete]').forEach((btn) => {
      btn.onclick = async () => {
        const meet = groupMeets.find((m) => m.id === Number(btn.dataset.meetDelete));
        if (!meet) return;
        if (!window.confirm(`Delete the meet “${meet.title}”? This can’t be undone.`)) return;
        try {
          await api('/api/groups/' + groupId + '/meets/' + meet.id, 'DELETE');
          const status = $('#meet-status');
          if (status) status.textContent = 'Meet deleted.';
          loadMeets(groupId);
        } catch (e) { alert(e.message); }
      };
    });
  } catch (e) {
    box.innerHTML = `<p class="muted">Meets could not be loaded just now (${esc(e.message)}).</p>`;
  }
}

// ---- Group announcements (general announcements, admin only) --
// Same pattern as meets: the group admin is the group's creator —
// the server enforces that, this page only decides whether to show
// the post form and the Edit/Delete buttons. Announcements come back
// newest first, with the time they were posted.
async function loadAnnouncements(groupId) {
  const box = $('#group-announcements');
  if (!box) return;
  box.innerHTML = '<p class="muted">Loading…</p>';
  try {
    const announcements = await api('/api/groups/' + groupId + '/announcements');
    groupAnnouncements = announcements;
    if (!announcements.length) {
      box.innerHTML = '<p class="muted">No announcements yet.</p>';
      return;
    }
    box.innerHTML = announcements.map((a) => {
      const posted = a.created_at ? new Date(a.created_at).toLocaleString('en-GB', {
        weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      }) : '';
      return `<div class="part announcement-card">
        <div class="row between"><h4>${esc(a.title)}</h4><span>${esc(posted)}</span></div>
        <div class="announcement-body">${esc(a.body)}</div>
        <div class="meta">Posted by ${a.posted_by_username ? '@' + esc(a.posted_by_username) : 'a Car Mods user'}</div>
        ${currentGroup && currentGroup.is_group_admin ? `<div class="row">
          <button class="btn small" data-announcement-edit="${a.id}" type="button">Edit</button>
          <button class="btn small danger" data-announcement-delete="${a.id}" type="button">Delete</button>
        </div>` : ''}
      </div>`;
    }).join('');
    box.querySelectorAll('[data-announcement-edit]').forEach((btn) => {
      btn.onclick = () => {
        const announcement = groupAnnouncements.find((a) => a.id === Number(btn.dataset.announcementEdit));
        if (!announcement) return;
        editingAnnouncementId = announcement.id;
        $('#announcement-title-input').value = announcement.title;
        $('#announcement-body-input').value = announcement.body;
        const postBtn = $('#post-announcement-btn');
        if (postBtn) postBtn.textContent = 'Save changes';
        const cancelBtn = $('#cancel-announcement-edit-btn');
        if (cancelBtn) cancelBtn.classList.remove('hidden');
        const status = $('#announcement-status');
        if (status) status.textContent = 'Editing “' + announcement.title + '” — save to keep your changes.';
        $('#post-announcement-form').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      };
    });
    box.querySelectorAll('[data-announcement-delete]').forEach((btn) => {
      btn.onclick = async () => {
        const announcement = groupAnnouncements.find((a) => a.id === Number(btn.dataset.announcementDelete));
        if (!announcement) return;
        if (!window.confirm(`Delete the announcement “${announcement.title}”? This can’t be undone.`)) return;
        try {
          await api('/api/groups/' + groupId + '/announcements/' + announcement.id, 'DELETE');
          const status = $('#announcement-status');
          if (status) status.textContent = 'Announcement deleted.';
          loadAnnouncements(groupId);
        } catch (e) { alert(e.message); }
      };
    });
  } catch (e) {
    box.innerHTML = `<p class="muted">Announcements could not be loaded just now (${esc(e.message)}).</p>`;
  }
}

function resetAnnouncementForm() {
  editingAnnouncementId = null;
  const form = $('#post-announcement-form');
  if (form) form.reset();
  const postBtn = $('#post-announcement-btn');
  if (postBtn) postBtn.textContent = 'Post announcement';
  const cancelBtn = $('#cancel-announcement-edit-btn');
  if (cancelBtn) cancelBtn.classList.add('hidden');
}

$('#post-announcement-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!currentGroupId) return;
  const status = $('#announcement-status');
  const body = {
    title: $('#announcement-title-input').value.trim(),
    body: $('#announcement-body-input').value.trim(),
  };
  try {
    if (editingAnnouncementId) {
      await api('/api/groups/' + currentGroupId + '/announcements/' + editingAnnouncementId, 'PATCH', body);
      if (status) status.textContent = 'Announcement updated.';
    } else {
      await api('/api/groups/' + currentGroupId + '/announcements', 'POST', body);
      if (status) status.textContent = 'Announcement posted.';
    }
    resetAnnouncementForm();
    loadAnnouncements(currentGroupId);
  } catch (err) {
    if (status) status.textContent = err.message;
  }
});
$('#cancel-announcement-edit-btn').onclick = () => {
  resetAnnouncementForm();
  const status = $('#announcement-status');
  if (status) status.textContent = '';
};

function resetGroupDeleteArm() {
  groupDeleteArmed = false;
  if (groupDeleteArmTimer) { clearTimeout(groupDeleteArmTimer); groupDeleteArmTimer = null; }
  const btn = $('#group-delete-btn');
  if (btn) btn.textContent = 'Delete group';
  const status = $('#group-delete-status');
  if (status) status.textContent = '';
}

// Delete group (admin only): first tap arms the button, second tap
// within 10 seconds confirms. On success, back to the groups list
// with a confirmation that the group was deleted.
$('#group-delete-btn').onclick = async () => {
  if (!currentGroupId || !currentGroup) return;
  const btn = $('#group-delete-btn');
  const status = $('#group-delete-status');
  if (!groupDeleteArmed) {
    groupDeleteArmed = true;
    if (btn) btn.textContent = 'Tap again to delete this group';
    if (status) status.textContent = 'Delete this group? This will remove all members, announcements and meet announcements. This can’t be undone.';
    groupDeleteArmTimer = setTimeout(resetGroupDeleteArm, 10000);
    return;
  }
  resetGroupDeleteArm();
  const groupName = currentGroup.name;
  try {
    await api('/api/groups/' + currentGroupId, 'DELETE');
    history.pushState(null, '', '/groups');
    showGroupsList();
    const listStatus = $('#create-group-status');
    if (listStatus) listStatus.textContent = `Group “${groupName}” deleted.`;
  } catch (e) {
    if (status) status.textContent = e.message;
  }
};

function resetMeetForm() {
  editingMeetId = null;
  const form = $('#post-meet-form');
  if (form) form.reset();
  const postBtn = $('#post-meet-btn');
  if (postBtn) postBtn.textContent = 'Post meet';
  const cancelBtn = $('#cancel-meet-edit-btn');
  if (cancelBtn) cancelBtn.classList.add('hidden');
}

$('#post-meet-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!currentGroupId) return;
  const status = $('#meet-status');
  const whenRaw = $('#meet-when-input').value;
  const body = {
    title: $('#meet-title-input').value.trim(),
    // datetime-local is local time; send it as an ISO instant so the
    // server stores the same moment, whatever time zone it runs in.
    meet_at: whenRaw ? new Date(whenRaw).toISOString() : '',
    location: $('#meet-location-input').value.trim(),
    description: $('#meet-desc-input').value.trim(),
  };
  try {
    if (editingMeetId) {
      await api('/api/groups/' + currentGroupId + '/meets/' + editingMeetId, 'PATCH', body);
      if (status) status.textContent = 'Meet updated.';
    } else {
      await api('/api/groups/' + currentGroupId + '/meets', 'POST', body);
      if (status) status.textContent = 'Meet posted.';
    }
    resetMeetForm();
    loadMeets(currentGroupId);
  } catch (err) {
    if (status) status.textContent = err.message;
  }
});
$('#cancel-meet-edit-btn').onclick = () => {
  resetMeetForm();
  const status = $('#meet-status');
  if (status) status.textContent = '';
};

$('#group-join-btn').onclick = async () => {
  if (!currentGroupId) return;
  try { await api('/api/groups/' + currentGroupId + '/join', 'POST'); loadGroupDetail(currentGroupId); }
  catch (e) { const s = $('#group-detail-status'); if (s) s.textContent = e.message; }
};
$('#group-leave-btn').onclick = async () => {
  if (!currentGroupId) return;
  try { await api('/api/groups/' + currentGroupId + '/leave', 'POST'); loadGroupDetail(currentGroupId); }
  catch (e) { const s = $('#group-detail-status'); if (s) s.textContent = e.message; }
};
$('#groups-back-btn').onclick = () => {
  history.pushState(null, '', '/groups');
  showGroupsList();
};
$('#create-group-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const status = $('#create-group-status');
  const name = $('#group-name-input').value.trim();
  const description = $('#group-desc-input').value.trim();
  if (status) status.textContent = 'Creating group…';
  try {
    const group = await api('/api/groups', 'POST', { name, description });
    e.target.reset();
    if (status) status.textContent = `Group “${group.name}” created — you’re a member.`;
    history.pushState(null, '', '/groups/' + group.id);
    loadGroupDetail(group.id);
  } catch (err) {
    if (status) status.textContent = err.message;
  }
});

// ---- User lookup (signed-in user) ---------------------------------------
// Search by @username (with or without the @, at least 2 characters)
// and view that user's public profile: @username plus their currently
// shared builds only. Private cars, emails and maintenance are never
// returned by the server, so they cannot be shown here either.
// Follow / unfollow on a profile uses the same endpoints as the
// share-link Follow button, and refreshes the Following list.
async function searchUsers() {
  const input = $('#user-lookup-input');
  const status = $('#user-lookup-status');
  const resultsBox = $('#user-lookup-results');
  const profileBox = $('#user-profile');
  if (!input || !resultsBox) return;
  const q = (input.value || '').trim();
  profileBox.innerHTML = '';
  if (q.replace(/^@/, '').length < 2) {
    status.textContent = 'Type at least 2 characters of a username.';
    resultsBox.innerHTML = '';
    return;
  }
  status.textContent = 'Searching…';
  resultsBox.innerHTML = '';
  try {
    const results = await api('/api/users/search?q=' + encodeURIComponent(q));
    if (!results.length) {
      status.textContent = 'No user found.';
      return;
    }
    status.textContent = '';
    resultsBox.innerHTML = results.map((r) => `
      <div class="part">
        <div class="row between"><h4>@${esc(r.username)}</h4><span>${r.shared_builds} shared build${r.shared_builds === 1 ? '' : 's'}</span></div>
        <div class="row"><button class="btn small primary" data-view-user="${esc(r.username)}" type="button">View profile</button></div>
      </div>`).join('');
    resultsBox.querySelectorAll('[data-view-user]').forEach((b) => {
      b.onclick = () => loadUserProfile(b.dataset.viewUser);
    });
  } catch (e) {
    status.textContent = e.message;
  }
}

async function loadUserProfile(username) {
  const profileBox = $('#user-profile');
  const status = $('#user-lookup-status');
  if (!profileBox) return;
  profileBox.innerHTML = '<p class="muted">Loading profile…</p>';
  try {
    const data = await api('/api/users/' + encodeURIComponent(username));
    if (status) status.textContent = '';
    profileBox.innerHTML = publicProfileHtml(data, false);
    profileBox.querySelectorAll('[data-profile-follow]').forEach((btn) => {
      btn.onclick = async () => {
        const carId = btn.dataset.profileFollow;
        const isFollowing = btn.textContent.includes('Following');
        try {
          const result = isFollowing
            ? await api('/api/follows/' + carId, 'DELETE')
            : await api('/api/follows/' + carId, 'POST');
          btn.textContent = result.following ? '✓ Following — tap to unfollow' : 'Follow this build';
          const countEl = profileBox.querySelector(`[data-follower-count="${carId}"]`);
          if (countEl) countEl.textContent = String(result.follower_count);
          loadFollowing();
        } catch (e) { alert(e.message); }
      };
    });
  } catch (e) {
    profileBox.innerHTML = `<p class="muted">${esc(e.message || 'No user found.')}</p>`;
  }
}

// Social links as clickable buttons, opening in a new tab. Only
// links the user set are in the data — the server stores them as
// normalised https URLs, and nothing else (never an email) is ever
// in a public profile, so it cannot be shown here either.
const SOCIAL_LABELS = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', facebook: 'Facebook', x: 'X (Twitter)', website: 'Website' };
const SOCIAL_ORDER = ['instagram', 'tiktok', 'youtube', 'facebook', 'x', 'website'];
function socialLinksHtml(socials) {
  const set = SOCIAL_ORDER.filter((p) => socials && socials[p]);
  if (!set.length) return '<p class="muted">No social links added yet.</p>';
  return '<div class="row social-links">' + set.map((p) =>
    `<a class="btn small" href="${esc(socials[p])}" target="_blank" rel="noopener">${esc(SOCIAL_LABELS[p])}</a>`).join('') + '</div>';
}

// Same links, but as bare buttons to sit in the share view's Follow
// row — no wrapper, no "No social links" text: when the owner has
// set no links this returns '' and the row is just the Follow button.
function shareSocialLinksHtml(socials) {
  const set = SOCIAL_ORDER.filter((p) => socials && socials[p]);
  if (!set.length) return '';
  return set.map((p) =>
    `<a class="btn small" href="${esc(socials[p])}" target="_blank" rel="noopener">${esc(SOCIAL_LABELS[p])}</a>`).join('');
}

// Shared rendering for a public profile: @username, social links and
// shared builds. Used by the Find-a-user profile view and by the
// My Profile preview (preview: true hides the Follow buttons —
// it is your own profile).
function publicProfileHtml(data, preview) {
  const builds = data.shared_builds || [];
  return `
    <h3>@${esc(data.username)}</h3>
    ${socialLinksHtml(data.socials)}
    ${builds.length ? builds.map((b) => {
      const title = [b.year, b.make, b.model, b.trim].filter(Boolean).join(' ');
      return `<div class="part">
        <div class="row between"><h4>${b.cover_photo_id ? `<img class="car-thumb" src="/api/photos/${b.cover_photo_id}" alt=""> ` : ''}${esc(title)}</h4><span>${b.fitted_count} fitted · ${b.parts_count} parts</span></div>
        <div class="meta">${[fullEngineType(b.engine_type, b.induction), powerLabel(b.power_ps), b.colour].filter(Boolean).map(esc).join(' · ')}</div>
        <div class="meta">👥 <span data-follower-count="${b.id}">${b.follower_count}</span> follower${b.follower_count === 1 ? '' : 's'}</div>
        <div class="row">
          <a class="btn small primary" href="${esc(b.share_path)}" target="_blank" rel="noopener">Open build</a>
          ${preview || (currentUser && currentUser.username === data.username)
            ? '<span class="muted">Your build — it’s already in your garage.</span>'
            : `<button class="btn small" data-profile-follow="${b.id}" type="button">${b.following ? '✓ Following — tap to unfollow' : 'Follow this build'}</button>`}
        </div>
      </div>`;
    }).join('') : `<p class="muted">@${esc(data.username)} hasn’t shared any builds yet.</p>`}`;
}

// ---- Photo map (/map, a separate page) ------------------------------
// A Leaflet map (OpenStreetMap tiles, no API key) centred on the
// UK, with a pin for every photo spot. Signed-in users post a spot
// by tapping the map to drop a pin — their location is never
// auto-detected, and there is no "use my location" button. Posting
// a spot shares that photo and its exact pin with every signed-in
// user, like a shared build, and the form says so (and warns not
// to pin a home address). Pins show a popup with the photo,
// caption, @username, linked car and date; the same spots are
// also listed below the map, newest first, so the page is still
// useful if Leaflet fails to load. Only the poster (or a site
// admin) can delete a spot.
let photoMap = null;
let photoMapMarkers = null;
let photoMapPickMarker = null;
let photoSpots = [];

// ---- Share-a-photo panels (Photo map + Gallery) ----------------------
// The post forms are hidden behind a small button until opened, so
// the map/grid is what you see first. The form itself is unchanged.
function setSharePanelOpen(panelId, btnId, open, openLabel) {
  const panel = $(panelId);
  const btn = $(btnId);
  if (!panel || !btn) return;
  panel.classList.toggle('hidden', !open);
  btn.setAttribute('aria-expanded', String(open));
  btn.textContent = open ? '✕ Close' : openLabel;
}
function wireShareToggle(panelId, btnId, openLabel) {
  const btn = $(btnId);
  if (!btn) return;
  btn.addEventListener('click', () => {
    const panel = $(panelId);
    if (!panel) return;
    const open = panel.classList.contains('hidden');
    setSharePanelOpen(panelId, btnId, open, openLabel);
    if (open && panel.scrollIntoView) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
}
wireShareToggle('#spot-share-panel', '#spot-share-toggle', '+ Post a photo spot');
wireShareToggle('#gallery-share-panel', '#gallery-share-toggle', '+ Share a photo');
$('#cancel-spot-btn').addEventListener('click', () => {
  $('#post-spot-form').reset();
  $('#spot-status').textContent = '';
  if (photoMapPickMarker && photoMap) { photoMap.removeLayer(photoMapPickMarker); photoMapPickMarker = null; }
  setSharePanelOpen('#spot-share-panel', '#spot-share-toggle', false, '+ Post a photo spot');
});
$('#cancel-gallery-btn').addEventListener('click', () => {
  $('#post-gallery-form').reset();
  $('#gallery-status').textContent = '';
  setSharePanelOpen('#gallery-share-panel', '#gallery-share-toggle', false, '+ Share a photo');
});

function showMapView(user) {
  currentUser = user;
  $('#auth-view').classList.add('hidden');
  $('#share-view').classList.add('hidden');
  $('#admin-view').classList.add('hidden');
  $('#app-view').classList.add('hidden');
  $('#profile-view').classList.add('hidden');
  $('#groups-view').classList.add('hidden');
  $('#gallery-view').classList.add('hidden');
  $('#feed-view').classList.add('hidden');
  $('#map-view').classList.remove('hidden');
  $('#user-bar').classList.remove('hidden');
  setUserIdentity(user);
  closeUserMenu();
  closeCommunityMenu();
  $('#admin-link').classList.toggle('hidden', !user.is_admin);
  setSharePanelOpen('#spot-share-panel', '#spot-share-toggle', false, '+ Post a photo spot');
  initPhotoMap();
  loadSpotCars();
  loadPhotoSpots();
}

function initPhotoMap() {
  const err = $('#map-error');
  if (!window.L) {
    if (err) {
      err.textContent = 'The map could not be loaded just now (the map library did not load) — the photo spots list below still works.';
      err.classList.remove('hidden');
    }
    return;
  }
  if (err) err.classList.add('hidden');
  if (!photoMap) {
    photoMap = L.map('photo-map').setView([54, -2], 6);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(photoMap);
    photoMapMarkers = L.layerGroup().addTo(photoMap);
    // Leaflet popups are built from HTML strings, so the Delete
    // button inside one is wired when the popup opens.
    photoMap.on('popupopen', (e) => {
      const btn = e.popup.getElement() && e.popup.getElement().querySelector('[data-spot-del]');
      if (btn) btn.onclick = () => deletePhotoSpot(Number(btn.dataset.spotDel));
    });
    // Tap the map to drop the pin for a new spot — this is the
    // only way a location is set; nothing auto-detects it.
    photoMap.on('click', (e) => {
      const lat = e.latlng.lat;
      const lng = e.latlng.lng;
      $('#spot-lat-input').value = lat.toFixed(5);
      $('#spot-lng-input').value = lng.toFixed(5);
      if (photoMapPickMarker) photoMapPickMarker.setLatLng(e.latlng);
      else photoMapPickMarker = L.marker(e.latlng).addTo(photoMap);
      photoMapPickMarker.bindPopup('Your pin — post the spot below to save it.').openPopup();
    });
  } else {
    // The map was built while hidden once; tell Leaflet to re-measure.
    setTimeout(() => photoMap.invalidateSize(), 0);
  }
}

async function loadSpotCars() {
  // Fills the car dropdown on both the Photo map and Gallery post
  // forms — the same spots, the same cars.
  const selects = [$('#spot-car-select'), $('#gallery-car-select')].filter(Boolean);
  if (!selects.length) return;
  try {
    const list = await api('/api/cars');
    for (const select of selects) {
      const current = select.value;
      select.innerHTML = '<option value="">No car — just the photo</option>' + list.map((c) => {
        const label = [c.year, c.make, c.model, c.trim].filter(Boolean).join(' ');
        return `<option value="${c.id}">${esc(label)}</option>`;
      }).join('');
      select.value = current;
    }
  } catch (e) {
    // The car dropdown is optional — posting still works without it.
  }
}

function spotPopupHtml(spot) {
  const who = spot.posted_by_username ? '@' + spot.posted_by_username : 'a Car Mods user';
  const when = spot.created_at ? new Date(spot.created_at).toLocaleDateString('en-GB') : '';
  return `<div class="spot-popup">
    <img src="${esc(spot.photo_url)}" alt="${esc(spot.caption || 'Photo spot')}">
    ${spot.caption ? `<p><strong>${esc(spot.caption)}</strong></p>` : ''}
    <p class="muted">By ${esc(who)}${when ? ' · ' + esc(when) : ''}${spot.car_label ? '<br>Car: ' + esc(spot.car_label) : ''}</p>
    ${spot.can_delete ? `<button class="btn small danger" data-spot-del="${spot.id}" type="button">Delete spot</button>` : ''}
  </div>`;
}

function renderPhotoSpots() {
  const box = $('#photo-spots-list');
  if (photoMapMarkers) {
    photoMapMarkers.clearLayers();
    // Only spots with a pin go on the map — spots posted from the
    // Gallery may have no location at all.
    for (const spot of photoSpots) {
      if (spot.lat === null || spot.lat === undefined || spot.lng === null || spot.lng === undefined) continue;
      const marker = L.marker([spot.lat, spot.lng]);
      marker.bindPopup(spotPopupHtml(spot));
      photoMapMarkers.addLayer(marker);
    }
  }
  if (!box) return;
  if (!photoSpots.length) {
    box.innerHTML = '<p class="muted">No photo spots yet — tap “+ Post a photo spot” above to post the first one.</p>';
    return;
  }
  box.innerHTML = photoSpots.map((spot) => {
    const who = spot.posted_by_username ? '@' + spot.posted_by_username : 'a Car Mods user';
    const when = spot.created_at ? new Date(spot.created_at).toLocaleDateString('en-GB') : '';
    return `<div class="part">
      <div class="row between"><h4>${spot.caption ? esc(spot.caption) : 'Photo spot'}</h4><span>${esc(when)}</span></div>
      <img class="spot-photo" src="${esc(spot.photo_url)}" alt="${esc(spot.caption || 'Photo spot')}">
      <div class="meta">By ${esc(who)}${spot.car_label ? ' · ' + esc(spot.car_label) : ''}${spot.lat !== null && spot.lat !== undefined && spot.lng !== null && spot.lng !== undefined ? ' · ' + Number(spot.lat).toFixed(4) + ', ' + Number(spot.lng).toFixed(4) : ' · No location pinned'}</div>
      <div class="row">
        ${spot.lat !== null && spot.lat !== undefined && spot.lng !== null && spot.lng !== undefined ? `<button class="btn small" data-spot-show="${spot.id}" type="button">Show on map</button>` : ''}
        ${spot.can_delete ? `<button class="btn small danger" data-spot-del="${spot.id}" type="button">Delete spot</button>` : ''}
      </div>
    </div>`;
  }).join('');
  box.querySelectorAll('[data-spot-show]').forEach((b) => {
    b.onclick = () => {
      const spot = photoSpots.find((s) => s.id === Number(b.dataset.spotShow));
      if (!spot || !photoMap) return;
      photoMap.setView([spot.lat, spot.lng], 12);
      const marker = photoMapMarkers.getLayers().find((m) => {
        const ll = m.getLatLng();
        return ll.lat === spot.lat && ll.lng === spot.lng;
      });
      if (marker) marker.openPopup();
      document.getElementById('photo-map').scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
  });
  box.querySelectorAll('[data-spot-del]').forEach((b) => {
    b.onclick = () => deletePhotoSpot(Number(b.dataset.spotDel));
  });
}

async function loadPhotoSpots() {
  const box = $('#photo-spots-list');
  try {
    photoSpots = await api('/api/photo-spots');
    renderPhotoSpots();
  } catch (e) {
    if (box) box.innerHTML = `<p class="muted">Photo spots could not be loaded just now (${esc(e.message)}).</p>`;
  }
}

async function deletePhotoSpot(spotId) {
  if (!confirm('Delete this photo spot? This can’t be undone.')) return;
  try {
    await api('/api/photo-spots/' + spotId, 'DELETE');
    loadPhotoSpots();
    // Keep the Gallery grid in step too when it is the page in use.
    if (!$('#gallery-view').classList.contains('hidden')) loadGallerySpots();
  } catch (e) { alert(e.message); }
}

$('#post-spot-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const status = $('#spot-status');
  const input = $('#spot-photo-input');
  const files = [...(input.files || [])];
  if (!files.length) { status.textContent = 'Choose a photo first.'; return; }
  const lat = $('#spot-lat-input').value.trim();
  const lng = $('#spot-lng-input').value.trim();
  if (!lat || !lng) { status.textContent = 'Tap the map to drop a pin first.'; return; }
  const caption = ($('#spot-caption-input').value || '').trim();
  const carId = $('#spot-car-select').value || null;
  status.textContent = 'Uploading…';
  try {
    const data = await fileToResizedDataUrl(files[0]);
    if (!data) throw new Error('That photo could not be read.');
    await api('/api/photo-spots', 'POST', {
      data,
      filename: files[0].name,
      caption,
      lat: Number(lat),
      lng: Number(lng),
      car_id: carId ? Number(carId) : null,
    });
    status.textContent = 'Photo spot posted.';
    e.target.reset();
    if (photoMapPickMarker) { photoMap.removeLayer(photoMapPickMarker); photoMapPickMarker = null; }
    setSharePanelOpen('#spot-share-panel', '#spot-share-toggle', false, '+ Post a photo spot');
    loadPhotoSpots();
  } catch (err) {
    status.textContent = err.message;
  }
});

// ---- Gallery (/gallery, a separate page) ------------------------------
// The same photo spots as the Photo map, shown as a photo grid,
// newest first — no second photo table, no second post flow. Posting
// from the Gallery uses the same POST /api/photo-spots endpoint;
// a location is optional there, so a Gallery spot with no pin shows
// in the grid but has no pin on the map. Tapping a tile opens it
// larger in the lightbox with the photographer, car and date, a link
// to the linked car when that car is shared, and a Delete button
// when the viewer may delete it.
function showGalleryView(user) {
  currentUser = user;
  $('#auth-view').classList.add('hidden');
  $('#share-view').classList.add('hidden');
  $('#admin-view').classList.add('hidden');
  $('#app-view').classList.add('hidden');
  $('#profile-view').classList.add('hidden');
  $('#groups-view').classList.add('hidden');
  $('#map-view').classList.add('hidden');
  $('#gallery-view').classList.remove('hidden');
  $('#user-bar').classList.remove('hidden');
  setUserIdentity(user);
  closeUserMenu();
  closeCommunityMenu();
  $('#admin-link').classList.toggle('hidden', !user.is_admin);
  setSharePanelOpen('#gallery-share-panel', '#gallery-share-toggle', false, '+ Share a photo');
  loadSpotCars();
  loadGallerySpots();
}

function openGalleryLightbox(spot) {
  const box = $('#photo-lightbox');
  const img = $('#photo-lightbox-img');
  if (!box || !img) { window.open(spot.photo_url, '_blank'); return; }
  img.src = spot.photo_url;
  $('#photo-lightbox-caption').textContent = spot.caption || '';
  const who = spot.posted_by_username ? '@' + spot.posted_by_username : 'a Car Mods user';
  const when = spot.created_at ? new Date(spot.created_at).toLocaleDateString('en-GB') : '';
  const meta = $('#photo-lightbox-meta');
  if (meta) meta.textContent = `By ${who}${when ? ' · ' + when : ''}${spot.car_label ? ' · ' + spot.car_label : ''}`;
  const actions = $('#photo-lightbox-actions');
  if (actions) {
    actions.innerHTML = '';
    if (spot.car_share_path) {
      const link = document.createElement('a');
      link.className = 'btn';
      link.href = spot.car_share_path;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = 'Open shared build';
      actions.appendChild(link);
    }
    if (spot.can_delete) {
      const del = document.createElement('button');
      del.className = 'btn danger';
      del.type = 'button';
      del.textContent = 'Delete photo';
      del.onclick = () => {
        closePhotoLightbox();
        deletePhotoSpot(spot.id);
      };
      actions.appendChild(del);
    }
  }
  box.classList.remove('hidden');
}

function renderGallery() {
  const grid = $('#gallery-grid');
  if (!grid) return;
  if (!photoSpots.length) {
    grid.innerHTML = '<p class="muted">No photos shared yet — tap “+ Share a photo” above to share the first one.</p>';
    return;
  }
  grid.innerHTML = photoSpots.map((spot) => {
    const who = spot.posted_by_username ? '@' + spot.posted_by_username : 'a Car Mods user';
    const when = spot.created_at ? new Date(spot.created_at).toLocaleDateString('en-GB') : '';
    return `<figure class="gallery-tile" data-gallery-spot="${spot.id}">
      <img src="${esc(spot.photo_url)}" alt="${esc(spot.caption || 'Shared photo')}" loading="lazy">
      ${spot.caption ? `<figcaption>${esc(spot.caption)}</figcaption>` : ''}
      <div class="gallery-meta">By ${esc(who)}${when ? ' · ' + esc(when) : ''}${spot.car_label ? '<br>' + esc(spot.car_label) : ''}</div>
    </figure>`;
  }).join('');
  grid.querySelectorAll('[data-gallery-spot]').forEach((tile) => {
    tile.onclick = () => {
      const spot = photoSpots.find((s) => s.id === Number(tile.dataset.gallerySpot));
      if (spot) openGalleryLightbox(spot);
    };
  });
}

async function loadGallerySpots() {
  const grid = $('#gallery-grid');
  try {
    photoSpots = await api('/api/photo-spots');
    renderGallery();
  } catch (e) {
    if (grid) grid.innerHTML = `<p class="muted">Photos could not be loaded just now (${esc(e.message)}).</p>`;
  }
}

$('#post-gallery-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const status = $('#gallery-status');
  const input = $('#gallery-photo-input');
  const files = [...(input.files || [])];
  if (!files.length) { status.textContent = 'Choose a photo first.'; return; }
  // Location is optional from the Gallery — both fields blank means
  // no pin; one without the other is a mistake, not a location.
  const lat = $('#gallery-lat-input').value.trim();
  const lng = $('#gallery-lng-input').value.trim();
  if ((lat && !lng) || (!lat && lng)) { status.textContent = 'Give both a latitude and a longitude, or leave both blank.'; return; }
  const caption = ($('#gallery-caption-input').value || '').trim();
  const carId = $('#gallery-car-select').value || null;
  status.textContent = 'Uploading…';
  try {
    const data = await fileToResizedDataUrl(files[0]);
    if (!data) throw new Error('That photo could not be read.');
    const body = {
      data,
      filename: files[0].name,
      caption,
      car_id: carId ? Number(carId) : null,
    };
    if (lat && lng) { body.lat = Number(lat); body.lng = Number(lng); }
    await api('/api/photo-spots', 'POST', body);
    status.textContent = 'Photo shared.';
    e.target.reset();
    setSharePanelOpen('#gallery-share-panel', '#gallery-share-toggle', false, '+ Share a photo');
    loadGallerySpots();
  } catch (err) {
    status.textContent = err.message;
  }
});

// ---- My Profile (/profile) ------------------------------------------------
// The signed-in user's own profile page: their @username, their
// social links (add / edit / remove, saved with PATCH
// /api/auth/profile) and a live preview of how their public profile
// looks to other users. Only their own links can be changed here —
// the server updates the signed-in user's row only.
function showProfileView(user) {
  currentUser = user;
  $('#auth-view').classList.add('hidden');
  $('#share-view').classList.add('hidden');
  $('#admin-view').classList.add('hidden');
  $('#app-view').classList.add('hidden');
  $('#groups-view').classList.add('hidden');
  $('#map-view').classList.add('hidden');
  $('#gallery-view').classList.add('hidden');
  $('#feed-view').classList.add('hidden');
  $('#profile-view').classList.remove('hidden');
  $('#user-bar').classList.remove('hidden');
  setUserIdentity(user);
  closeUserMenu();
  closeCommunityMenu();
  $('#admin-link').classList.toggle('hidden', !user.is_admin);
  loadProfilePage(user);
}

function fillSocialsForm(socials) {
  for (const p of SOCIAL_ORDER) {
    const input = $('#social-' + p);
    if (input) input.value = (socials && socials[p]) || '';
  }
}

function loadProfilePage(user) {
  const line = $('#profile-username-line');
  if (line) {
    line.innerHTML = user.username
      ? `You’re <strong>@${esc(user.username)}</strong> — your username is permanent and can’t be changed.`
      : 'You haven’t picked a username yet — pick one in the account menu to get a public profile others can find.';
  }
  fillSocialsForm(user.socials || {});
  renderProfilePreview(user);
}

async function renderProfilePreview(user) {
  const box = $('#profile-preview');
  if (!box) return;
  if (!user.username) {
    box.innerHTML = '<p class="muted">Pick a username first — your public profile appears here once you have one.</p>';
    return;
  }
  box.innerHTML = '<p class="muted">Loading preview…</p>';
  try {
    const data = await api('/api/users/' + encodeURIComponent(user.username));
    box.innerHTML = publicProfileHtml(data, true);
  } catch (e) {
    box.innerHTML = `<p class="muted">Preview could not be loaded just now (${esc(e.message)}).</p>`;
  }
}

async function saveSocials(e) {
  if (e) e.preventDefault();
  const status = $('#socials-status');
  const socials = {};
  for (const p of SOCIAL_ORDER) {
    const input = $('#social-' + p);
    socials[p] = input ? input.value.trim() : '';
  }
  if (status) status.textContent = 'Saving…';
  try {
    const user = await api('/api/auth/profile', 'PATCH', { socials });
    currentUser = user;
    // Refill the form with the normalised URLs the server stored,
    // so what is shown is exactly what other users will see.
    fillSocialsForm(user.socials || {});
    if (status) status.textContent = 'Social links saved.';
    renderProfilePreview(user);
  } catch (err) {
    if (status) status.textContent = err.message;
  }
}
const socialsForm = $('#socials-form');
if (socialsForm) socialsForm.addEventListener('submit', saveSocials);

const userLookupBtn = $('#user-lookup-btn');
if (userLookupBtn) userLookupBtn.onclick = searchUsers;
const userLookupInput = $('#user-lookup-input');
if (userLookupInput) userLookupInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); searchUsers(); } });

// ---- Similar cars for sale ------------------------------------------------
// eBay, Facebook Marketplace and AutoTrader have no open listings API,
// so this section shows labelled search links built from this car's
// specs (make + model + trim, year ± 2 years) — never invented
// listings, prices or locations. The server builds the URLs.
async function renderSimilarCars() {
  const box = $('#similar-results');
  if (!box) return;
  const car = cars.find((c) => c.id === selectedCarId);
  if (!car) { box.innerHTML = '<p class="muted">Pick a car first.</p>'; return; }
  box.innerHTML = '<p class="muted">Finding similar cars…</p>';
  try {
    const data = await api(`/api/similar-cars?carId=${selectedCarId}`);
    const carLabel = [data.car.year, data.car.make, data.car.model, data.car.trim, data.car.engine_type, powerLabel(data.car.power_ps)].filter(Boolean).join(' ');
    if (!data.links.length) {
      box.innerHTML = `<p class="muted">${esc(data.message || 'Similar-car searches need a make and model on this car.')}</p>`;
      return;
    }
    box.innerHTML = `<p><strong>Similar to: ${esc(carLabel)}</strong>${data.year_from ? ` · years ${data.year_from}–${data.year_to}` : ''}</p>` +
      data.links.map((l) =>
        `<a class="finder-link" href="${esc(l.url)}" target="_blank" rel="noopener"><strong>${esc(l.label)}</strong><br><span class="muted">${esc(l.note)}</span></a>`).join('') +
      `<p class="muted">Tip: open each site and use its own filters — price, mileage, distance and postcode — to narrow it down. Facebook Marketplace needs you to be signed in to Facebook.</p>`;
  } catch (e) {
    box.innerHTML = `<p class="muted">Similar cars could not be loaded just now (${esc(e.message)}).</p>`;
  }
}

// ---- Sharing (owner) ------------------------------------------------------
async function renderShareFollowers(car) {
  const box = $('#share-followers');
  if (!box) return;
  box.textContent = '';
  if (!car.shared || !car.share_token) return;
  try {
    const data = await api('/api/cars/' + car.id + '/followers');
    const names = (data.followers || []).filter(Boolean).map((u) => '@' + u);
    box.textContent = data.follower_count
      ? `👥 Followed by ${data.follower_count}${names.length ? ' — ' + names.join(', ') : ''}`
      : '👥 No followers yet — share the link and people can follow this build.';
  } catch (e) {
    box.textContent = '';
  }
}
function renderSharePanel(car) {
  $('#share-panel').classList.add('hidden');
  const on = !!car.shared && !!car.share_token;
  $('#share-on').classList.toggle('hidden', !on);
  $('#share-off').classList.toggle('hidden', on);
  if (on) $('#share-link').value = location.origin + '/share/' + car.share_token;
  renderShareFollowers(car);
}
$('#share-car').onclick = () => $('#share-panel').classList.toggle('hidden');
$('#start-sharing').onclick = async () => {
  try {
    const updated = await api(`/api/cars/${selectedCarId}/share`, 'POST');
    const car = cars.find((c) => c.id === selectedCarId);
    Object.assign(car, updated);
    renderSharePanel(car);
    renderCars(); // refresh the garage share notice (now at least one shared)
  } catch (e) { alert(e.message); }
};
$('#stop-sharing').onclick = async () => {
  if (!confirm('Stop sharing this car? The old link will stop working.')) return;
  try {
    await api(`/api/cars/${selectedCarId}/unshare`, 'POST');
    const car = cars.find((c) => c.id === selectedCarId);
    car.shared = false; car.share_token = null;
    renderSharePanel(car);
    renderCars(); // refresh the garage share notice (may reappear)
  } catch (e) { alert(e.message); }
};
$('#regenerate-share-link').onclick = async () => {
  if (!confirm('Generate a new share link? The old link will stop working.')) return;
  try {
    const updated = await api(`/api/cars/${selectedCarId}/regenerate-share`, 'POST');
    const car = cars.find((c) => c.id === selectedCarId);
    Object.assign(car, updated);
    renderSharePanel(car);
  } catch (e) { alert(e.message); }
};
$('#copy-share-link').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('#share-link').value);
    $('#copy-share-link').textContent = 'Copied ✓';
    setTimeout(() => { $('#copy-share-link').textContent = 'Copy link'; }, 2000);
  } catch (e) {
    $('#share-link').select();
    alert('Copy the link from the box above.');
  }
};

// ---- Parts / plans (owner) ------------------------------------------------
function renderParts() {
  const q = ($('#part-search').value || '').toLowerCase();
  const fs = $('#part-filter-status').value;
  const fc = $('#part-filter-category').value;
  const cats = [...new Set(parts.map((p) => p.category).filter(Boolean))];
  $('#part-filter-category').innerHTML = '<option value="">All categories</option>' +
    cats.map((c) => `<option ${c === fc ? 'selected' : ''}>${esc(c)}</option>`).join('');

  const list = parts.filter((p) =>
    (!q || (p.name + ' ' + (p.notes || '') + ' ' + (p.seller || '')).toLowerCase().includes(q)) &&
    (!fs || p.status === fs) && (!fc || p.category === fc));

  $('#part-list').innerHTML = list.length ? list.map((p) => `
    <div class="part">
      <div class="row between"><h4>${esc(p.name)}</h4><span>${gbp(p.price_pence)}</span></div>
      <div class="meta">${[p.category, p.seller, p.order_ref ? 'Order ' + p.order_ref : '', p.tracking_ref ? 'Tracking ' + p.tracking_ref : ''].filter(Boolean).map(esc).join(' · ')}</div>
      ${p.notes ? `<div class="meta">${esc(p.notes)}</div>` : ''}
      <div class="meta">${[p.date_ordered ? 'Ordered ' + p.date_ordered : '', p.date_delivered ? 'Delivered ' + p.date_delivered : '', p.date_fitted ? 'Fitted ' + p.date_fitted : ''].filter(Boolean).join(' · ')}</div>
      <div class="stepper">${STATUSES.map((s) =>
        `<button class="btn small ${p.status === s ? 'active' : ''}" data-part="${p.id}" data-status="${s}">${s[0].toUpperCase() + s.slice(1)}</button>`).join('')}
        <button class="btn small" data-edit-part="${p.id}">Edit</button>
        <button class="btn small danger" data-del-part="${p.id}">Delete</button>
      </div>
    </div>`).join('') : (parts.length ? '<p class="muted">No parts match those filters — try clearing your search or filters.</p>' : '<p class="muted">No parts yet — tap “+ Add a part” above to add your first one.</p>');

  document.querySelectorAll('[data-part]').forEach((b) => {
    b.onclick = async () => { await api('/api/parts/' + b.dataset.part, 'PATCH', { status: b.dataset.status }); loadSelected(); };
  });
  document.querySelectorAll('[data-del-part]').forEach((b) => {
    b.onclick = async () => { if (confirm('Delete this part? This can\u2019t be undone.')) { await api('/api/parts/' + b.dataset.delPart, 'DELETE'); loadSelected(); } };
  });
  document.querySelectorAll('[data-edit-part]').forEach((b) => {
    b.onclick = () => {
      const p = parts.find((x) => x.id === Number(b.dataset.editPart));
      const price = prompt('Price (£) — leave blank to clear', p.price_pence == null ? '' : (p.price_pence / 100).toFixed(2));
      if (price === null) return;
      const notes = prompt('Notes', p.notes || '');
      if (notes === null) return;
      api('/api/parts/' + p.id, 'PATCH', {
        price_pence: price === '' ? null : Math.round(parseFloat(price) * 100),
        notes: notes || null,
      }).then(loadSelected).catch((e) => alert(e.message));
    };
  });
}

function renderPlans() {
  $('#plan-list').innerHTML = plans.length ? plans.map((pl) => {
    const linked = parts.filter((p) => p.plan_id === pl.id);
    const fitted = linked.filter((p) => p.status === 'fitted').length;
    const spend = linked.reduce((s, p) => s + (p.price_pence || 0), 0);
    const pct = linked.length ? Math.round((fitted / linked.length) * 100) : 0;
    return `<div class="plan">
      <div class="row between"><h4>${esc(pl.title)}</h4><span>${gbp(pl.est_cost_pence)}</span></div>
      <div class="meta">${[pl.category, 'Priority: ' + pl.priority, pl.status, pl.target_date ? 'Target ' + pl.target_date : ''].filter(Boolean).map(esc).join(' · ')}</div>
      ${pl.notes ? `<div class="meta">${esc(pl.notes)}</div>` : ''}
      <div class="meta">Linked parts: ${fitted}/${linked.length} fitted · ${gbp(spend)} spent on linked parts</div>
      <div class="progress"><div style="width:${pct}%"></div></div>
      <div class="stepper">${PLAN_STATUSES.map((s) =>
        `<button class="btn small ${pl.status === s ? 'active' : ''}" data-plan="${pl.id}" data-status="${s}">${esc(s)}</button>`).join('')}
        <button class="btn small danger" data-del-plan="${pl.id}">Delete</button>
      </div>
    </div>`;
  }).join('') : '<p class="muted">No plans yet — tap “+ Add a plan” above to plan your next mod.</p>';

  document.querySelectorAll('[data-plan]').forEach((b) => {
    b.onclick = async () => { await api('/api/plans/' + b.dataset.plan, 'PATCH', { status: b.dataset.status }); loadSelected(); };
  });
  document.querySelectorAll('[data-del-plan]').forEach((b) => {
    b.onclick = async () => { if (confirm('Delete this plan? Parts linked to it will stay in the tracker, unlinked.')) { await api('/api/plans/' + b.dataset.delPlan, 'DELETE'); loadSelected(); } };
  });
}

// ---- Maintenance (owner) ------------------------------------------------
// Records are newest first. The highlight box shows the latest oil
// change (date, mileage, oil grade) and the next due date / mileage
// from the newest record that has one set. Maintenance is private:
// it is never sent to the share view, so nothing here leaks through
// a share link.
const MAINT_TYPES = ['Oil change', 'Interim service', 'Full service', 'MOT', 'Brake service', 'Coolant', 'Other'];
const OIL_GRADES = ['0W-20', '0W-30', '0W-40', '5W-20', '5W-30', '5W-40', '10W-30', '10W-40', '15W-40'];
// Postgres DATE columns come back as ISO timestamps — show YYYY-MM-DD.
const fmtDate = (d) => d ? String(d).slice(0, 10) : '';
const fmtMiles = (n) => n == null ? '' : Number(n).toLocaleString('en-GB') + ' miles';
const todayStr = () => new Date().toISOString().slice(0, 10);

function renderMaintenance() {
  const sorted = [...maintenance].sort((a, b) =>
    (fmtDate(b.date) || '').localeCompare(fmtDate(a.date) || '') || b.id - a.id);
  const latestOil = sorted.find((m) => m.type === 'Oil change');
  const nextDue = sorted.find((m) => m.next_due_date || m.next_due_mileage != null);
  const hi = $('#maint-highlight');
  if (!latestOil && !nextDue) {
    hi.innerHTML = '';
  } else {
    hi.innerHTML = `<div class="maint-highlight">` +
      (latestOil
        ? `<div>🛢️ <strong>Latest oil change:</strong> ${esc(fmtDate(latestOil.date))}` +
          (latestOil.mileage != null ? ` · ${esc(fmtMiles(latestOil.mileage))}` : '') +
          (latestOil.oil_type ? ` · ${esc(latestOil.oil_type)}` : '') +
          (latestOil.oil_filter ? ` · filter: ${esc(latestOil.oil_filter)}` : '') + `</div>`
        : '') +
      (nextDue
        ? `<div>⏰ <strong>Next due:</strong> ` +
          [nextDue.next_due_date ? fmtDate(nextDue.next_due_date) : '', nextDue.next_due_mileage != null ? fmtMiles(nextDue.next_due_mileage) : ''].filter(Boolean).map(esc).join(' · ') +
          ` <span class="muted">(from ${esc(nextDue.type)} on ${esc(fmtDate(nextDue.date))})</span></div>`
        : '') +
      `</div>`;
  }

  $('#maint-list').innerHTML = sorted.length ? sorted.map((m) => `
    <div class="maint">
      <div class="row between"><h4>${esc(m.type)}</h4><span>${gbp(m.cost_pence)}</span></div>
      <div class="meta">${[fmtDate(m.date), m.mileage != null ? fmtMiles(m.mileage) : '', m.oil_type ? 'Oil: ' + m.oil_type : '', m.oil_filter ? 'Filter: ' + m.oil_filter : '', m.garage].filter(Boolean).map(esc).join(' · ')}</div>
      ${m.parts_used ? `<div class="meta">Parts used: ${esc(m.parts_used)}</div>` : ''}
      ${m.notes ? `<div class="meta">${esc(m.notes)}</div>` : ''}
      ${(m.next_due_date || m.next_due_mileage != null) ? `<div class="meta">Next due: ${[fmtDate(m.next_due_date), m.next_due_mileage != null ? fmtMiles(m.next_due_mileage) : ''].filter(Boolean).map(esc).join(' · ')}</div>` : ''}
      <div class="stepper">
        <button class="btn small" data-edit-maint="${m.id}">Edit</button>
        <button class="btn small danger" data-del-maint="${m.id}">Delete</button>
      </div>
    </div>`).join('') : '<p class="muted">No maintenance recorded yet — tap “+ Add a record” above to log your first oil change or service.</p>';

  document.querySelectorAll('[data-del-maint]').forEach((b) => {
    b.onclick = async () => { if (confirm('Delete this maintenance record? This can’t be undone.')) { await api('/api/maintenance/' + b.dataset.delMaint, 'DELETE'); loadSelected(); } };
  });
  document.querySelectorAll('[data-edit-maint]').forEach((b) => {
    b.onclick = () => startEditMaintenance(Number(b.dataset.editMaint));
  });
}

function maintFormBody(form) {
  const f = new FormData(form);
  const body = Object.fromEntries(f.entries());
  const oilType = body.oil_type === 'Other' ? (body.oil_type_other || '').trim() : (body.oil_type || null);
  return {
    type: body.type,
    date: body.date,
    mileage: body.mileage ? Number(body.mileage) : null,
    oil_type: oilType || null,
    oil_filter: body.oil_filter || null,
    parts_used: body.parts_used || null,
    cost_pence: body.cost ? Math.round(parseFloat(body.cost) * 100) : null,
    garage: body.garage || null,
    notes: body.notes || null,
    next_due_date: body.next_due_date || null,
    next_due_mileage: body.next_due_mileage ? Number(body.next_due_mileage) : null,
  };
}

function resetMaintForm() {
  editingMaintId = null;
  const form = $('#add-maint-form');
  form.reset();
  form.querySelector('[name="oil_type_other"]').classList.add('hidden');
  $('#maint-submit').textContent = 'Add record';
}

function startEditMaintenance(id) {
  const m = maintenance.find((x) => x.id === id);
  if (!m) return;
  editingMaintId = id;
  const form = $('#add-maint-form');
  form.elements.type.value = m.type;
  form.elements.date.value = fmtDate(m.date);
  form.elements.mileage.value = m.mileage ?? '';
  const oilSel = form.elements.oil_type;
  const oilOther = form.elements.oil_type_other;
  if (m.oil_type && OIL_GRADES.includes(m.oil_type)) { oilSel.value = m.oil_type; oilOther.classList.add('hidden'); oilOther.value = ''; }
  else if (m.oil_type) { oilSel.value = 'Other'; oilOther.classList.remove('hidden'); oilOther.value = m.oil_type; }
  else { oilSel.value = ''; oilOther.classList.add('hidden'); oilOther.value = ''; }
  form.elements.oil_filter.value = m.oil_filter || '';
  form.elements.parts_used.value = m.parts_used || '';
  form.elements.cost.value = m.cost_pence == null ? '' : (m.cost_pence / 100).toFixed(2);
  form.elements.garage.value = m.garage || '';
  form.elements.next_due_date.value = fmtDate(m.next_due_date);
  form.elements.next_due_mileage.value = m.next_due_mileage ?? '';
  form.elements.notes.value = m.notes || '';
  $('#maint-submit').textContent = 'Save record';
  form.classList.remove('hidden');
  form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ---- Reminders (owner) ------------------------------------------------
// MOT / tax / service reminders for this car. The server returns
// them already ordered — overdue first, then upcoming soonest first,
// then done — and merges in the automatic ones: MOT and tax dates
// stored on the car from a DVLA lookup (source 'dvla') and the next
// service due date from the latest maintenance record (source
// 'maintenance'). Automatic reminders have no Mark done / Delete
// buttons: they change when the DVLA dates or the maintenance
// record change. Reminders are in-app only — no emails or
// notifications are sent. They are never sent to the share view.
const fmtDateUK = (d) => {
  if (!d) return '';
  const dt = new Date(String(d).slice(0, 10) + 'T00:00:00Z');
  return Number.isNaN(dt.getTime()) ? String(d).slice(0, 10)
    : dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};
const daysUntil = (due) => {
  const ms = new Date(String(due).slice(0, 10) + 'T00:00:00Z') - new Date(todayStr() + 'T00:00:00Z');
  return Math.round(ms / 86400000);
};
function reminderLabel(r) {
  if (r.done) return 'Done';
  const n = daysUntil(r.due_date);
  if (n < 0) return Math.abs(n) === 1 ? '1 day overdue' : Math.abs(n) + ' days overdue';
  if (n === 0) return 'Due today';
  if (n === 1) return 'in 1 day';
  return 'in ' + n + ' days';
}
function renderReminders() {
  const list = $('#reminder-list');
  if (!list) return;
  if (!reminders.length) {
    list.innerHTML = '<p class="muted">No reminders yet — run a reg lookup to pull in MOT and tax dates, or add one below.</p>';
  } else {
    list.innerHTML = reminders.map((r) => {
      const overdue = !r.done && daysUntil(r.due_date) < 0;
      const soon = !r.done && !overdue && daysUntil(r.due_date) <= 30;
      const sourceNote = r.source === 'dvla' ? 'From DVLA lookup'
        : r.source === 'maintenance' ? 'From Maintenance' : '';
      return `<div class="maint reminder ${r.done ? 'reminder-done' : ''} ${overdue ? 'reminder-overdue' : ''} ${soon ? 'reminder-soon' : ''}">
      <div class="row between"><h4>${esc(r.type)}</h4><span class="${overdue ? 'reminder-overdue-text' : ''}">${esc(reminderLabel(r))}</span></div>
      <div class="meta">${esc(fmtDateUK(r.due_date))}${r.mileage != null ? ' · ' + esc(fmtMiles(r.mileage)) : ''}${sourceNote ? ' · ' + esc(sourceNote) : ''}</div>
      ${r.note ? `<div class="meta">${esc(r.note)}</div>` : ''}
      ${r.source === 'manual' ? `<div class="stepper">
        <button class="btn small" data-reminder-done="${r.id}">${r.done ? 'Mark not done' : 'Mark done'}</button>
        <button class="btn small danger" data-reminder-del="${r.id}">Delete</button>
      </div>` : `<div class="meta">Automatic — it changes when the DVLA dates or the maintenance record change. Add a manual reminder for the same date to replace it.</div>`}
    </div>`;
    }).join('');
  }
  list.querySelectorAll('[data-reminder-done]').forEach((b) => {
    b.onclick = async () => {
      const r = reminders.find((x) => String(x.id) === b.dataset.reminderDone);
      await api('/api/reminders/' + b.dataset.reminderDone, 'PATCH', { done: !(r && r.done) });
      loadSelected();
    };
  });
  list.querySelectorAll('[data-reminder-del]').forEach((b) => {
    b.onclick = async () => {
      if (confirm('Delete this reminder? This can’t be undone.')) {
        await api('/api/reminders/' + b.dataset.reminderDel, 'DELETE');
        loadSelected();
      }
    };
  });
  // The DVLA refresh button only makes sense when the car has a reg.
  const car = cars.find((c) => c.id === selectedCarId);
  const refreshBtn = $('#refresh-dates');
  if (refreshBtn) refreshBtn.classList.toggle('hidden', !(car && car.registration));
}

// Nearest upcoming reminder, shown on the spec plate: an overdue
// one first (in red), otherwise the soonest upcoming one. Hidden
// when there is nothing outstanding.
function renderReminderSummary() {
  const box = $('#reminder-summary');
  if (!box) return;
  const outstanding = reminders.filter((r) => !r.done);
  if (!outstanding.length) { box.classList.add('hidden'); box.textContent = ''; return; }
  const overdue = outstanding.filter((r) => daysUntil(r.due_date) < 0)
    .sort((a, b) => a.due_date.localeCompare(b.due_date))[0];
  const next = overdue || [...outstanding].sort((a, b) => a.due_date.localeCompare(b.due_date))[0];
  box.classList.remove('hidden');
  box.classList.toggle('reminder-overdue-text', !!overdue);
  box.textContent = (overdue ? '⚠️ ' : '⏰ ') + next.type + ' ' +
    (overdue ? 'overdue by ' + Math.abs(daysUntil(next.due_date)) + (Math.abs(daysUntil(next.due_date)) === 1 ? ' day' : ' days')
      : 'due ' + reminderLabel(next)) +
    ' — ' + fmtDateUK(next.due_date);
}

$('#show-add-reminder').onclick = () => $('#add-reminder-form').classList.toggle('hidden');
$('#add-reminder-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  try {
    await api(`/api/cars/${selectedCarId}/reminders`, 'POST', {
      type: f.get('type'), due_date: f.get('due_date'),
      mileage: f.get('mileage') ? Number(f.get('mileage')) : null,
      note: f.get('note') || null,
    });
    e.target.reset();
    e.target.classList.add('hidden');
    loadSelected();
  } catch (err) { alert(err.message); }
});
$('#refresh-dates').onclick = async () => {
  const status = $('#refresh-dates-status');
  const btn = $('#refresh-dates');
  btn.disabled = true;
  status.textContent = 'Asking DVLA…';
  try {
    const updated = await api(`/api/cars/${selectedCarId}/refresh-dates`, 'POST');
    const car = cars.find((c) => c.id === selectedCarId);
    if (car && updated) { car.mot_expiry_date = updated.mot_expiry_date; car.tax_due_date = updated.tax_due_date; }
    status.textContent = updated.refreshed
      ? 'DVLA dates saved' + (updated.mot_expiry_date ? ' — MOT until ' + fmtDateUK(updated.mot_expiry_date) : '') + (updated.tax_due_date ? ', tax due ' + fmtDateUK(updated.tax_due_date) : '') + '.'
      : (updated.message || 'No dates returned.');
    loadSelected();
  } catch (err) {
    status.textContent = err.message;
  } finally {
    btn.disabled = false;
  }
};

// ---- Service-kit finder ---------------------------------------------------
// GET /api/finder/service-kits?carId=<id> tries to fetch real eBay UK
// service-kit listings live for the selected car, cheapest first.
// When eBay blocks the fetch (its bot protection returns 403 to this
// server), the server returns no listings and honest eBay UK /
// Google Shopping search links instead — those links are always
// shown, and prices always come from the seller's page.
async function renderServiceKits() {
  const box = $('#service-kit-results');
  if (!box) return;
  if (!selectedCarId) { box.innerHTML = '<p class="muted">Pick a car first.</p>'; return; }
  const car = cars.find((c) => c.id === selectedCarId);
  box.innerHTML = `<p class="muted">Finding service kits for ${esc(car ? carSearchLabel(car) : 'this car')}…</p>`;
  try {
    const data = await api(`/api/finder/service-kits?carId=${selectedCarId}`);
    serviceKitResults = data.listings || [];
    let html = '';
    if (serviceKitResults.length) {
      html += `<h4>Cheapest first — ${serviceKitResults.length} kit${serviceKitResults.length === 1 ? '' : 's'} (live from eBay UK)</h4>` +
        serviceKitResults.map((k, i) => `
        <div class="wb-card">
          <div class="wb-body">
            <div class="row between"><h4>${esc(k.name)}</h4><span>${esc(k.price_label || '—')}</span></div>
            <div class="meta">${esc(k.seller || 'eBay UK')}</div>
            <div class="row">
              <a class="btn small" href="${esc(k.url)}" target="_blank" rel="noopener">View on eBay</a>
              <button class="btn small primary" data-kit-add="${i}">+ Add to parts</button>
              <button class="btn small" data-kit-log="${i}">Log as maintenance</button>
            </div>
          </div>
        </div>`).join('');
    } else {
      html += `<p class="muted">${esc(data.message || 'No service-kit listings could be fetched live just now.')}</p>`;
    }
    html += `<p><strong>Searched:</strong> ${esc((data.queries || []).join(' · '))}</p>` +
      (data.links || []).map((l) =>
        `<a class="finder-link" href="${esc(l.url)}" target="_blank" rel="noopener"><strong>${esc(l.label)}</strong><br><span class="muted">${esc(l.note)}</span></a>`).join('');
    box.innerHTML = html;
    box.querySelectorAll('[data-kit-add]').forEach((b) => {
      b.onclick = () => addServiceKitToParts(Number(b.dataset.kitAdd), b);
    });
    box.querySelectorAll('[data-kit-log]').forEach((b) => {
      b.onclick = () => logServiceKitAsMaintenance(Number(b.dataset.kitLog));
    });
  } catch (e) {
    box.innerHTML = `<p class="muted">Service kits could not be loaded just now (${esc(e.message)}).</p>`;
  }
}

async function addServiceKitToParts(index, btn) {
  const k = serviceKitResults[index];
  if (!k || !selectedCarId) return;
  btn.disabled = true;
  btn.textContent = 'Adding…';
  try {
    await api(`/api/cars/${selectedCarId}/parts`, 'POST', {
      name: k.name,
      category: 'Service',
      price_pence: k.price_pence,
      seller: k.seller || 'eBay UK',
      status: 'watching',
      notes: 'Service kit — ' + k.url,
    });
    btn.textContent = 'Added ✓';
    await loadSelected();
    showCarSection('parts');
  } catch (e) {
    alert(e.message);
    btn.disabled = false;
    btn.textContent = '+ Add to parts';
  }
}

// Pre-fills the maintenance form from a service kit (parts used, cost,
// supplier, link) so the kit can be logged as a record once it is
// fitted — the user still picks the type and date before saving.
function logServiceKitAsMaintenance(index) {
  const k = serviceKitResults[index];
  if (!k) return;
  resetMaintForm();
  const form = $('#add-maint-form');
  form.elements.parts_used.value = k.name;
  form.elements.cost.value = k.price_pence == null ? '' : (k.price_pence / 100).toFixed(2);
  form.elements.garage.value = k.seller || 'eBay UK';
  form.elements.notes.value = 'Service kit — ' + k.url;
  form.elements.date.value = todayStr();
  form.classList.remove('hidden');
  form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  form.elements.type.focus();
}

// ---- Parts finder: links out, never invents listings ---------------------
// Wheelbase Alloys (wheelbasealloys.com) is a UK alloy wheel retailer.
// Its site search is https://www.wheelbasealloys.com/search?q=<query>
// (verified 1 Dec 2026: that URL returns Wheelbase's search page, with the
// query in its canonical link) and its vehicle fitment guide is at
// https://www.wheelbasealloys.com/alloy-wheels/fitment-guide
// (verified: "Find your alloy wheels and tyres by vehicle make and model").
// Wheelbase links are shown ONLY for wheel searches — never invent
// Wheelbase listings, prices, stock, or specific wheel models.
const WHEELBASE_SEARCH_URL = 'https://www.wheelbasealloys.com/search?q=';
const WHEELBASE_FITMENT_URL = 'https://www.wheelbasealloys.com/alloy-wheels/fitment-guide';
function isWheelQuery(query) {
  return /\b(wheel|wheels|alloy|alloys|rim|rims)\b/i.test(query || '');
}
function finderLinks(query) {
  const q = encodeURIComponent(query);
  const links = [
    { label: 'eBay UK', url: `https://www.ebay.co.uk/sch/i.html?_nkw=${q}`, note: 'Search eBay UK for "' + query + '"' },
    { label: 'Google Shopping', url: `https://www.google.com/search?tbm=shop&q=${q}`, note: 'Search Google Shopping for "' + query + '"' },
  ];
  if (isWheelQuery(query)) {
    links.push(
      { label: 'Wheelbase Alloys', url: WHEELBASE_SEARCH_URL + q, note: 'Search Wheelbase Alloys for "' + query + '"' },
      { label: 'Wheelbase — fitment guide', url: WHEELBASE_FITMENT_URL, note: 'Find wheels by vehicle on Wheelbase — pick make, model and size' },
    );
  }
  return links;
}
// ---- Wheelbase Alloys, shown inside the app ---------------------------
// For wheel searches the server fetches real Wheelbase listings from
// Wheelbase's own search API (/api/finder/wheelbase) and renders them
// here as cards. Each card has an "Add to parts" button that adds that
// wheel to the selected car's tracker as Watching, with its Wheelbase
// price, seller "Wheelbase Alloys" and source link. If Wheelbase can't
// be reached or returns nothing, the Wheelbase search link below is
// the fallback — listings are never invented.
let wheelbaseResults = [];
let fitmentResults = [];
let currentFitmentPcd = null; // PCD of the car the fitment cards are for, if known.
let wheelbasePage = 1; // current page of the brand search, 12 wheels per page.
let fitmentPage = 1; // current page of the fitment list, 12 wheels per page.
// Shared card renderer for Wheelbase listings, used by both the brand
// search and the PCD fitment search. `source` tells the Add button
// which result array the card came from. Cards show the wheel's
// picture when Wheelbase gives one (image_url); a wheel with no
// picture gets a "No photo" placeholder instead of a broken image,
// and an image that fails to load removes itself (onerror).
// `opts.append` appends a further page of cards to the ones already
// shown, instead of replacing them; `opts.hasMore` controls the
// "Load more wheels" button, and `opts.onLoadMore` loads the next page.
function wheelbaseCardHtml(w, index, source) {
  const img = w.image_url
    ? `<img class="wb-img" src="${esc(w.image_url)}" alt="${esc(w.name)}" loading="lazy" onerror="this.remove()">`
    : `<div class="wb-img wb-img-placeholder" aria-hidden="true">No photo</div>`;
  return `
    <div class="wb-card">
      ${img}
      <div class="wb-body">
        <div class="row between"><h4>${esc(w.name)}</h4><span>${esc(w.price_label || '—')}</span></div>
        <div class="meta">${esc(w.detail)}</div>
        <div class="row">
          <a class="btn small" href="${esc(w.url)}" target="_blank" rel="noopener">View on Wheelbase</a>
          <button class="btn small primary" data-wb-add="${index}" data-wb-source="${source}">+ Add to parts</button>
        </div>
      </div>
    </div>`;
}
function renderWheelbaseCards(box, listings, total, source, opts = {}) {
  const append = !!opts.append;
  if (!append) {
    box.innerHTML = `<h4>Wheelbase Alloys — <span class="wb-shown">0</span> shown${total ? ' of ' + total : ''} (live from Wheelbase)</h4><div class="wb-cards"></div><div class="wb-more"></div>`;
  }
  const cardsEl = box.querySelector('.wb-cards');
  const shownEl = box.querySelector('.wb-shown');
  const moreEl = box.querySelector('.wb-more');
  if (!cardsEl) return;
  cardsEl.insertAdjacentHTML('beforeend', listings.map((w, i) => wheelbaseCardHtml(w, (opts.baseIndex || 0) + i, source)).join(''));
  box.querySelectorAll('[data-wb-add]').forEach((b) => {
    b.onclick = () => addWheelbaseToParts(Number(b.dataset.wbAdd), b, b.dataset.wbSource);
  });
  if (shownEl) shownEl.textContent = String(cardsEl.children.length);
  if (moreEl) {
    if (opts.hasMore) {
      moreEl.innerHTML = `<button class="btn wb-load-more">Load more wheels</button>`;
      moreEl.querySelector('.wb-load-more').onclick = (e) => {
        e.target.disabled = true;
        e.target.textContent = 'Loading…';
        opts.onLoadMore();
      };
    } else if (total > 12 && cardsEl.children.length >= total) {
      moreEl.innerHTML = `<p class="muted">No more wheels — you've seen all ${total}.</p>`;
    } else {
      moreEl.innerHTML = '';
    }
  }
}
// ---- Wheelbase fitment by vehicle (PCD) ---------------------------------
// When a car from the garage is picked and the search is about wheels,
// the server resolves that car to a Wheelbase variant, reads the PCD
// from Wheelbase's own fitment data, and returns only wheels Wheelbase
// has fitment-checked for that exact vehicle. Nothing here guesses a
// PCD — if the server could not determine one, its message says so.
async function showWheelbaseFitment(carId, size, page = 1) {
  const box = $('#wheelbase-fitment-results');
  if (!box) return;
  const car = cars.find((c) => c.id === carId);
  const carLabel = car ? carSearchLabel(car) : 'your car';
  if (page === 1) {
    fitmentResults = [];
    fitmentPage = 1;
    box.innerHTML = `<p class="muted">Checking Wheelbase fitment for ${esc(carLabel)}…</p>`;
  }
  try {
    const data = await api(`/api/finder/wheelbase-fitment?carId=${carId}` + (size ? `&size=${size}` : '') + `&page=${page}`);
    const newListings = data.listings || [];
    const baseIndex = fitmentResults.length;
    fitmentResults.push(...newListings);
    fitmentPage = data.page || page;
    if (page === 1) {
      currentFitmentPcd = data.pcd || null;
      const pcdLine = data.pcd
        ? `<strong>PCD ${esc(data.pcd)}</strong>${data.offset_min != null ? ` · offset ${data.offset_min}–${data.offset_max}mm` : ''}`
        : 'PCD could not be determined from Wheelbase for this car.';
      const vehicleLine = data.vehicle
        ? `${esc(data.vehicle.make)} ${esc(data.vehicle.model)} — ${esc(data.vehicle.variant)}${data.vehicle.year ? ' · ' + data.vehicle.year : ''}`
        : carLabel;
      const sizeChips = (data.sizes || []).length
        ? `<div class="chips">` + data.sizes.map((s) =>
          `<button class="chip${s.inch === data.size_inch ? ' active' : ''}" data-fit-size="${s.inch}">${s.inch}&Prime;</button>`).join('') + '</div>'
        : '';
      box.innerHTML = `<h4>🔧 Wheels that fit ${esc(carLabel)}</h4>
      <p>${vehicleLine} — ${pcdLine}</p>
      ${sizeChips}
      ${data.error || data.message ? `<p class="muted">${esc(data.error || data.message)}</p>` : ''}
      <p class="muted">${fitmentResults.length ? `Fitment-checked by Wheelbase for this vehicle — ${data.total} wheels in ${data.size_inch}&Prime; listed on Wheelbase.` : ''} <a href="${esc(data.wheelbase_url || 'https://www.wheelbasealloys.com/alloy-wheels/fitment-guide')}" target="_blank" rel="noopener">See them on Wheelbase</a></p>`;
      box.querySelectorAll('[data-fit-size]').forEach((b) => {
        b.onclick = () => showWheelbaseFitment(carId, Number(b.dataset.fitSize));
      });
    }
    if (fitmentResults.length) {
      let cards = box.querySelector('#wheelbase-fitment-cards');
      if (!cards) {
        cards = document.createElement('div');
        cards.id = 'wheelbase-fitment-cards';
        box.appendChild(cards);
      }
      renderWheelbaseCards(cards, newListings, data.total, 'fitment', {
        append: page > 1, baseIndex, hasMore: !!data.has_more,
        onLoadMore: () => showWheelbaseFitment(carId, size, fitmentPage + 1),
      });
    }
  } catch (e) {
    if (page === 1) box.innerHTML = `<p class="muted">Wheelbase fitment could not be checked just now (${esc(e.message)}) — check it on Wheelbase’s fitment guide instead.</p>`;
  }
}
async function showWheelbase(query, page = 1) {
  const box = $('#wheelbase-results');
  if (!box) return;
  if (page === 1) {
    wheelbaseResults = [];
    wheelbasePage = 1;
    box.innerHTML = '<p class="muted">Loading Wheelbase alloys…</p>';
  }
  try {
    const data = await api('/api/finder/wheelbase?q=' + encodeURIComponent(query) + `&page=${page}`);
    const newListings = data.listings || [];
    if (page === 1 && !newListings.length) {
      box.innerHTML = `<p class="muted">${esc(data.error || data.message || 'No Wheelbase alloys found for that search.')}</p>` +
        (data.suggestions ? `<p class="muted">Try a wheel brand:</p><div class="chips">` +
          data.suggestions.map((s) => `<button class="chip" data-brand="${esc(s)}">${esc(s)}</button>`).join('') + '</div>' : '');
      box.querySelectorAll('[data-brand]').forEach((b) => {
        b.onclick = () => {
          $('#finder-part').value = b.dataset.brand + ' wheels';
          showFinderResults('Search: ' + b.dataset.brand + ' wheels', [b.dataset.brand + ' wheels']);
        };
      });
      return;
    }
    const baseIndex = wheelbaseResults.length;
    wheelbaseResults.push(...newListings);
    wheelbasePage = data.page || page;
    renderWheelbaseCards(box, newListings, data.total, 'search', {
      append: page > 1, baseIndex, hasMore: !!data.has_more,
      onLoadMore: () => showWheelbase(query, wheelbasePage + 1),
    });
  } catch (e) {
    if (page === 1) box.innerHTML = `<p class="muted">Wheelbase could not be reached just now — use the Wheelbase search link above instead.</p>`;
  }
}
async function addWheelbaseToParts(index, btn, source) {
  const w = (source === 'fitment' ? fitmentResults : wheelbaseResults)[index];
  if (!w) return;
  if (!selectedCarId) { alert('Add or pick a car in your garage first.'); return; }
  btn.disabled = true;
  btn.textContent = 'Adding…';
  try {
    await api(`/api/cars/${selectedCarId}/parts`, 'POST', {
      name: w.name,
      category: 'Wheels & tyres',
      price_pence: w.price_pence,
      seller: 'Wheelbase Alloys',
      status: 'watching',
      notes: 'From Wheelbase Alloys — ' + w.url + (w.detail ? ' · ' + w.detail : '') +
        (source === 'fitment' && currentFitmentPcd ? ' · PCD ' + currentFitmentPcd : ''),
    });
    btn.textContent = 'Added ✓';
    await loadSelected();
    showCarSection('parts');
  } catch (e) {
    alert(e.message);
    btn.disabled = false;
    btn.textContent = '+ Add to parts';
  }
}
function showFinderResults(title, queries) {
  const query = queries[0] || '';
  const wheel = isWheelQuery(query);
  // When a garage car is picked and the search is about wheels, show
  // the PCD fitment section first — wheels Wheelbase has checked
  // against that exact car's PCD — then the brand search below it.
  // Fitment is for the car picked in the finder's car dropdown, if any;
  // otherwise the garage's currently selected car.
  let fitmentCarId = null;
  if (wheel) {
    const pickedId = Number($('#finder-car-select').value || 0);
    fitmentCarId = pickedId || selectedCarId;
  }
  $('#finder-results').innerHTML = `<h4>${esc(title)}</h4>` +
    (fitmentCarId ? '<div id="wheelbase-fitment-results"></div>' : '') +
    queries.map((q) => `
    <p><strong>${esc(q)}</strong></p>` + finderLinks(q).map((l) =>
      `<a class="finder-link" href="${l.url}" target="_blank" rel="noopener"><strong>${esc(l.label)}</strong><br><span class="muted">${esc(l.note)}</span></a>`).join('')).join('') +
    (wheel ? '<div id="wheelbase-results"></div>' : '');
  if (fitmentCarId) showWheelbaseFitment(fitmentCarId);
  if (wheel) showWheelbase(query);
}
function renderFinderChips() {
  const car = cars.find((c) => c.id === selectedCarId);
  // Pick-a-car dropdown for the finder (garage cars, not free text).
  const sel = $('#finder-car-select');
  sel.innerHTML = '<option value="">Any car</option>' +
    cars.map((c) => `<option value="${c.id}">${esc(carSearchLabel(c))}</option>`).join('');
  sel.value = car ? String(car.id) : '';
  $('#finder-chips').innerHTML = FINDER_CATEGORIES.map((cat) =>
    `<button class="chip" data-cat="${esc(cat)}">${esc(cat)}</button>`).join('');
  document.querySelectorAll('#finder-chips .chip').forEach((b) => {
    b.onclick = () => {
      const chosenId = Number($('#finder-car-select').value || 0);
      const chosenCar = chosenId ? cars.find((c) => c.id === chosenId) : null;
      const chosen = chosenCar ? carSearchLabel(chosenCar) : '';
      showFinderResults('Browse: ' + (chosen || 'any car') + ' — ' + b.dataset.cat, [chosen ? chosen + ' ' + b.dataset.cat : b.dataset.cat]);
    };
  });
}

// ---- Admin panel --------------------------------------------------------
// Only reachable at /admin. The API enforces admin access; a non-admin
// who opens the URL directly sees the 403 message here instead of stats.
// The panel has two tabs: Visitors (stats) and Feedback (submitted
// feedback). They use their own admin-tab/admin-tabpane classes so the
// garage's section wiring (which targets #car-section-select/.tabpane)
// never touches them.
function showAdminTab(name) {
  document.querySelectorAll('.admin-tab').forEach((x) => x.classList.toggle('active', x.dataset.adminTab === name));
  document.querySelectorAll('.admin-tabpane').forEach((p) => p.classList.add('hidden'));
  const pane = $('#admin-tab-' + name);
  if (pane) pane.classList.remove('hidden');
}
document.querySelectorAll('.admin-tab').forEach((t) => {
  t.addEventListener('click', () => showAdminTab(t.dataset.adminTab));
});
async function loadAdmin() {
  $('#auth-view').classList.add('hidden');
  $('#app-view').classList.add('hidden');
  $('#share-view').classList.add('hidden');
  $('#groups-view').classList.add('hidden');
  $('#admin-view').classList.remove('hidden');
  try {
    const stats = await api('/api/admin/stats');
    $('#admin-error').classList.add('hidden');
    $('#admin-stats').classList.remove('hidden');
    $('#stat-total-visits').textContent = stats.total_visits;
    $('#stat-total-uniques').textContent = stats.total_unique_visitors;
    $('#stat-month-visits').textContent = stats.this_month_visits;
    $('#stat-month-uniques').textContent = stats.this_month_unique_visitors;
    $('#admin-monthly').innerHTML = stats.monthly.length
      ? `<table class="admin-table"><tr><th>Month</th><th>Visits</th><th>Unique visitors</th></tr>` +
        stats.monthly.map((m) => `<tr><td>${esc(m.month)}</td><td>${m.visits}</td><td>${m.uniques}</td></tr>`).join('') +
        '</table>'
      : '<p class="muted">No signed-in visits recorded yet.</p>';
    // Visitors, grouped by signed-in account: one row per visitor
    // email, with their total visit count and last visit — most
    // visits first. (The server groups the rows; this just renders
    // them, falling back to the older per-load field if present.)
    const visitors = stats.visitors || [];
    $('#admin-visitors').innerHTML = visitors.length
      ? `<table class="admin-table"><tr><th>Visitor</th><th>Visits</th><th>Last visit</th></tr>` +
        visitors.map((v) => `<tr><td>${esc(v.visitor_username ? '@' + v.visitor_username : (v.visitor_email || '—'))}</td><td>${v.visits}</td><td>${esc(new Date(v.last_visit).toLocaleString())}</td></tr>`).join('') +
        '</table>'
      : '<p class="muted">No signed-in visits recorded yet.</p>';
  } catch (e) {
    // Stats failed — show the error but keep the tabs (including the
    // Feedback tab) visible, so feedback is still reachable.
    const el = $('#admin-error');
    el.textContent = e.message;
    el.classList.remove('hidden');
  }
  // Feedback is loaded separately so a failure here never hides the
  // visitor stats above. Non-admins get 403 from this endpoint.
  try {
    const feedback = await api('/api/admin/feedback');
    $('#admin-feedback').innerHTML = feedback.length
      ? feedback.map((f) => `
        <div class="part">
          <div class="row between"><h4>${esc(f.type)}</h4><span>${esc(new Date(f.created_at).toLocaleString())}</span></div>
          <div class="meta">${esc(f.message)}</div>
          <div class="meta">${esc(f.user_username ? '@' + f.user_username : f.user_email)}${f.contact ? ' · Contact: ' + esc(f.contact) : ''}</div>
        </div>`).join('')
      : '<p class="muted">No feedback yet — feedback sent from the app will appear here.</p>';
  } catch (e) {
    $('#admin-feedback').innerHTML = `<p class="muted">Feedback could not be loaded (${esc(e.message)}).</p>`;
  }
}

// ---- Read-only shared view ------------------------------------------------
async function loadShare(token) {
  $('#auth-view').classList.add('hidden');
  $('#app-view').classList.add('hidden');
  $('#profile-view').classList.add('hidden');
  $('#groups-view').classList.add('hidden');
  $('#map-view').classList.add('hidden');
  $('#gallery-view').classList.add('hidden');
  $('#feed-view').classList.add('hidden');
  $('#user-bar').classList.add('hidden');
  const view = $('#share-view');
  view.classList.remove('hidden');
  // Is the visitor signed in? Only a signed-in visitor can follow —
  // a signed-out visitor sees a "Log in to follow" prompt instead.
  let me = null;
  try { me = await api('/api/auth/me'); } catch (e) { me = null; }
  try {
    const data = await api('/api/share/' + encodeURIComponent(token));
    const car = data.car;
    const sParts = data.parts, sPlans = data.plans;
    const spent = sParts.filter((p) => p.status === 'fitted' || p.status === 'delivered' || p.status === 'ordered')
      .reduce((s, p) => s + (p.price_pence || 0), 0);
    const fitted = sParts.filter((p) => p.status === 'fitted').length;
    const title = [car.year, car.make, car.model, car.trim].filter(Boolean).join(' ');
    const ownerLine = data.owner_username ? `Built by @${esc(data.owner_username)}` : 'Built by a Car Mods user';
    const followerLine = `👥 ${data.follower_count} follower${data.follower_count === 1 ? '' : 's'}`;
    const followHtml = me
      ? `<button id="share-follow-btn" class="btn ${data.following ? '' : 'primary'}" type="button">${data.following ? '✓ Following — tap to unfollow' : 'Follow this build'}</button>`
      : `<a class="btn primary" href="/">Log in to follow this build</a>`;
    $('#share-content').innerHTML = `
      <section class="card spec">
        <h2>${esc(title)}</h2>
        <p class="muted">${ownerLine} · ${followerLine}</p>
        <div class="row" id="share-follow-row">${followHtml}${shareSocialLinksHtml(data.socials)}<span class="muted" id="share-comment-count">💬 ${data.comment_count} comment${data.comment_count === 1 ? '' : 's'}</span></div>
        <p class="muted">${[fullEngineType(car.engine_type, car.induction), powerLabel(car.power_ps), car.colour].filter(Boolean).map(esc).join(' · ')}</p>
        ${car.notes ? `<p class="muted">${esc(car.notes)}</p>` : ''}
        <div class="totals">
          <div class="total"><span class="total-num">${gbp(spent)}</span><span class="total-label">Spent so far</span></div>
          <div class="total"><span class="total-num">${fitted}</span><span class="total-label">Parts fitted</span></div>
          <div class="total"><span class="total-num">${sParts.length}</span><span class="total-label">Parts tracked</span></div>
          <div class="total"><span class="total-num">${sPlans.length}</span><span class="total-label">Plans</span></div>
        </div>
      </section>
      ${data.photos && data.photos.length ? `<section class="card">
        <h3>Photos</h3>
        <div class="photo-gallery">
          ${data.photos.map((p) => `
            <figure class="photo-item">
              <img src="${esc(p.url)}" alt="${esc(p.caption || 'Build photo')}" data-share-photo="${p.id}" loading="lazy">
              ${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ''}
            </figure>`).join('')}
        </div>
      </section>` : ''}
      <section class="card">
        <h3>Parts</h3>
        ${sParts.length ? sParts.map((p) => `
          <div class="part">
            <div class="row between"><h4>${esc(p.name)}</h4><span>${gbp(p.price_pence)}</span></div>
            <div class="meta">${[p.category, p.seller, p.status].filter(Boolean).map(esc).join(' · ')}</div>
            ${p.notes ? `<div class="meta">${esc(p.notes)}</div>` : ''}
          </div>`).join('') : '<p class="muted">No parts tracked for this car yet.</p>'}
      </section>
      <section class="card">
        <h3>Mod plans</h3>
        ${sPlans.length ? sPlans.map((pl) => {
          const linked = sParts.filter((p) => p.plan_id === pl.id);
          const lf = linked.filter((p) => p.status === 'fitted').length;
          return `<div class="plan">
            <div class="row between"><h4>${esc(pl.title)}</h4><span>${gbp(pl.est_cost_pence)}</span></div>
            <div class="meta">${[pl.category, 'Priority: ' + pl.priority, pl.status, pl.target_date ? 'Target ' + pl.target_date : ''].filter(Boolean).map(esc).join(' · ')}</div>
            ${pl.notes ? `<div class="meta">${esc(pl.notes)}</div>` : ''}
            <div class="meta">Linked parts: ${lf}/${linked.length} fitted</div>
          </div>`;
        }).join('') : '<p class="muted">No mod plans for this car yet.</p>'}
      </section>
      <section class="card">
        <h3 id="share-comments-heading">Comments (${data.comment_count})</h3>
        <div id="share-comments-list"><p class="muted">Loading…</p></div>
        <div id="share-comment-form-wrap"></div>
      </section>`;
    // Shared-build photos: tap a thumbnail to view it larger.
    document.querySelectorAll('#share-content [data-share-photo]').forEach((img) => {
      img.onclick = () => {
        const p = (data.photos || []).find((x) => x.id === Number(img.dataset.sharePhoto));
        openPhotoLightbox(img.src, p ? p.caption : '');
      };
    });
    // Follow / unfollow this build (signed-in visitors only). The
    // button updates in place; the count comes from the server.
    const followBtn = $('#share-follow-btn');
    if (followBtn) {
      followBtn.onclick = async () => {
        try {
          const result = data.following
            ? await api('/api/follows/' + car.id, 'DELETE')
            : await api('/api/follows/' + car.id, 'POST');
          data.following = result.following;
          data.follower_count = result.follower_count;
          followBtn.textContent = result.following ? '✓ Following — tap to unfollow' : 'Follow this build';
          followBtn.classList.toggle('primary', !result.following);
        } catch (e) { alert(e.message); }
      };
    }
    // Comments on this shared build — the one thing a visitor can
    // add. Everyone with the link can read them; signed-in users
    // can post; signed-out visitors get a log-in prompt instead.
    loadShareComments(token, me, data);
  } catch (e) {
    $('#share-content').innerHTML = `<section class="card"><h3>Share link not available</h3><p class="muted">${esc(e.message)}</p><p><a href="/">Go to Car Mods</a></p></section>`;
  }
}

// ---- Comments on a shared build ------------------------------------------
// Newest first. Each comment shows the commenter's @username only
// (never their email) and when it was posted. Delete buttons are
// shown only where the server says the viewer may delete (its
// author, or the build owner) — the server enforces it too.
let shareComments = [];
async function loadShareComments(token, me, shareData) {
  const list = $('#share-comments-list');
  const formWrap = $('#share-comment-form-wrap');
  if (!list) return;
  list.innerHTML = '<p class="muted">Loading…</p>';
  // Comment form (signed-in) or log-in prompt (signed-out).
  if (formWrap) {
    if (me) {
      formWrap.innerHTML = `
        <div class="row" style="margin-top:12px">
          <textarea id="share-comment-input" rows="3" maxlength="1000" placeholder="Write a comment… (up to 1000 characters)"></textarea>
        </div>
        <div class="row" style="margin-top:8px">
          <button id="share-comment-post-btn" class="btn primary" type="button">Post comment</button>
          <span id="share-comment-status" class="muted"></span>
        </div>`;
      const postBtn = $('#share-comment-post-btn');
      postBtn.onclick = async () => {
        const input = $('#share-comment-input');
        const status = $('#share-comment-status');
        const body = (input.value || '').trim();
        if (!body) { if (status) status.textContent = 'Write a comment first.'; return; }
        postBtn.disabled = true;
        try {
          await api('/api/share/' + encodeURIComponent(token) + '/comments', 'POST', { body });
          input.value = '';
          if (status) status.textContent = 'Comment posted.';
          loadShareComments(token, me, shareData);
        } catch (e) {
          if (status) status.textContent = e.message;
          postBtn.disabled = false;
        }
      };
    } else {
      formWrap.innerHTML = '<p class="muted" style="margin-top:12px"><a href="/">Log in to comment</a> on this build.</p>';
    }
  }
  try {
    const comments = await api('/api/share/' + encodeURIComponent(token) + '/comments');
    shareComments = comments;
    const heading = $('#share-comments-heading');
    if (heading) heading.textContent = `Comments (${comments.length})`;
    const countEl = $('#share-comment-count');
    if (countEl) countEl.textContent = `💬 ${comments.length} comment${comments.length === 1 ? '' : 's'}`;
    if (!comments.length) {
      list.innerHTML = '<p class="muted">No comments yet — be the first to say something about this build.</p>';
      return;
    }
    list.innerHTML = comments.map((c) => {
      const posted = c.created_at ? new Date(c.created_at).toLocaleString('en-GB', {
        weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      }) : '';
      return `<div class="part comment-card">
        <div class="row between"><h4>${c.posted_by_username ? '@' + esc(c.posted_by_username) : 'A Car Mods user'}</h4><span>${esc(posted)}</span></div>
        <div class="comment-body">${esc(c.body)}</div>
        ${c.can_delete ? `<div class="row"><button class="btn small danger" data-comment-delete="${c.id}" type="button">Delete</button></div>` : ''}
      </div>`;
    }).join('');
    list.querySelectorAll('[data-comment-delete]').forEach((btn) => {
      btn.onclick = async () => {
        if (!window.confirm('Delete this comment? This can’t be undone.')) return;
        try {
          await api('/api/comments/' + btn.dataset.commentDelete, 'DELETE');
          loadShareComments(token, me, shareData);
        } catch (e) { alert(e.message); }
      };
    });
  } catch (e) {
    list.innerHTML = `<p class="muted">Comments could not be loaded just now (${esc(e.message)}).</p>`;
  }
}

// ---- Comments on a car, seen from the owner's garage ---------------------
// Same comments as on the share view, but the owner does not have to
// open the share link to check them. The garage car list carries a
// comment count (💬 N, only when there are comments). An unshared car
// has no comments, so the card just says sharing needs to be on first
// — never an error. The owner can delete any comment on their own
// car from here, and can reply while the car is shared (the reply
// goes through the share-comments endpoint, so it only works while
// sharing is on).
async function renderGarageComments(car) {
  const section = $('#garage-comments-section');
  if (!section) return;
  const heading = $('#garage-comments-heading');
  const note = $('#garage-comments-note');
  const list = $('#garage-comments-list');
  const formWrap = $('#garage-comment-form-wrap');
  const openShare = $('#garage-comments-open-share');
  const shared = !!car.shared && !!car.share_token;
  if (openShare) {
    openShare.classList.toggle('hidden', !shared);
    if (shared) openShare.href = location.origin + '/share/' + car.share_token;
  }
  if (formWrap) formWrap.innerHTML = '';
  if (!shared) {
    if (heading) heading.textContent = 'Comments on this build';
    if (note) note.textContent = 'Sharing is off for this car — turn sharing on and people who open your build can leave comments here.';
    if (list) list.innerHTML = '';
    return;
  }
  if (note) note.textContent = 'Comments people have left on your shared build, newest first. You can delete any of them, and reply below.';
  if (list) list.innerHTML = '<p class="muted">Loading…</p>';
  // Reply form (owner, while shared).
  if (formWrap) {
    formWrap.innerHTML = `
      <div class="row" style="margin-top:12px">
        <textarea id="garage-comment-input" rows="3" maxlength="1000" placeholder="Reply as the build owner… (up to 1000 characters)"></textarea>
      </div>
      <div class="row" style="margin-top:8px">
        <button id="garage-comment-post-btn" class="btn primary" type="button">Post reply</button>
        <span id="garage-comment-status" class="muted"></span>
      </div>`;
    const postBtn = $('#garage-comment-post-btn');
    postBtn.onclick = async () => {
      const input = $('#garage-comment-input');
      const status = $('#garage-comment-status');
      const body = (input.value || '').trim();
      if (!body) { if (status) status.textContent = 'Write a comment first.'; return; }
      postBtn.disabled = true;
      try {
        await api('/api/share/' + encodeURIComponent(car.share_token) + '/comments', 'POST', { body });
        input.value = '';
        if (status) status.textContent = 'Reply posted.';
        renderGarageComments(car);
        loadCars();
      } catch (e) {
        if (status) status.textContent = e.message;
        postBtn.disabled = false;
      }
    };
  }
  try {
    const comments = await api(`/api/cars/${car.id}/comments`);
    if (heading) heading.textContent = `Comments on this build (${comments.length})`;
    if (!comments.length) {
      list.innerHTML = '<p class="muted">No comments yet — share your build and people can leave one.</p>';
      return;
    }
    list.innerHTML = comments.map((c) => {
      const posted = c.created_at ? new Date(c.created_at).toLocaleString('en-GB', {
        weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      }) : '';
      return `<div class="part comment-card">
        <div class="row between"><h4>${c.posted_by_username ? '@' + esc(c.posted_by_username) : 'A Car Mods user'}</h4><span>${esc(posted)}</span></div>
        <div class="comment-body">${esc(c.body)}</div>
        ${c.can_delete ? `<div class="row"><button class="btn small danger" data-garage-comment-delete="${c.id}" type="button">Delete</button></div>` : ''}
      </div>`;
    }).join('');
    list.querySelectorAll('[data-garage-comment-delete]').forEach((btn) => {
      btn.onclick = async () => {
        if (!window.confirm('Delete this comment? This can’t be undone.')) return;
        try {
          await api('/api/comments/' + btn.dataset.garageCommentDelete, 'DELETE');
          renderGarageComments(car);
          loadCars();
        } catch (e) { alert(e.message); }
      };
    });
  } catch (e) {
    list.innerHTML = `<p class="muted">Comments could not be loaded just now (${esc(e.message)}).</p>`;
  }
}

// ---- Collapsible car-page sections -------------------------------------
// Photos, Comments on this build, and each Section pane (Parts, Mod
// plans, Maintenance, Parts finder, Similar cars) can be minimised
// to just their header row — tap the header (chevron + title) to
// collapse, tap again to expand. Collapsing only hides the body;
// search/filter text, photo uploads and comment forms are left
// untouched in the DOM, so expanding again loses nothing. The
// collapsed state is per car, remembered in localStorage, and the
// default is expanded. The spec plate is left alone: its header
// holds the Share / Edit / Delete actions, so collapsing it would
// hide the actions themselves; the Share panel already opens and
// closes on its own.
const COLLAPSE_STORAGE_KEY = 'car-mods-collapsed-sections';
function loadCollapseState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(COLLAPSE_STORAGE_KEY) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) { return {}; }
}
function saveCollapseState(state) {
  try { localStorage.setItem(COLLAPSE_STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* private mode — collapsing still works for this visit */ }
}
function isSectionCollapsed(key) {
  if (!selectedCarId) return false;
  const state = loadCollapseState();
  return !!(state[selectedCarId] && state[selectedCarId][key]);
}
function applyCarCollapses() {
  document.querySelectorAll('[data-collapse-section]').forEach((section) => {
    const key = section.dataset.collapseSection;
    const collapsed = isSectionCollapsed(key);
    section.classList.toggle('collapsed', collapsed);
    const btn = section.querySelector('[data-collapse-toggle]');
    if (btn) btn.setAttribute('aria-expanded', String(!collapsed));
  });
}
document.querySelectorAll('[data-collapse-toggle]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.collapseToggle;
    const section = btn.closest('[data-collapse-section]');
    if (!section) return;
    const collapsed = !section.classList.contains('collapsed');
    section.classList.toggle('collapsed', collapsed);
    btn.setAttribute('aria-expanded', String(!collapsed));
    if (selectedCarId) {
      const state = loadCollapseState();
      if (!state[selectedCarId]) state[selectedCarId] = {};
      state[selectedCarId][key] = collapsed;
      saveCollapseState(state);
    }
  });
});

// ---- Car sections (dropdown) ------------------------------------------------
// The per-car sections (Parts tracker, Mod plans, Maintenance,
// Reminders, Parts finder, Similar cars) are picked from one
// dropdown, not a tab bar.
// Selecting an option shows that section and hides the others. All
// section data is loaded when the car is picked (loadSelected), so
// switching sections is just a visibility change — nothing re-fetches.
// Default section is Parts, matching the initial HTML state.
const CAR_SECTIONS = ['parts', 'plans', 'maintenance', 'reminders', 'finder', 'similar'];
function showCarSection(name) {
  if (!CAR_SECTIONS.includes(name)) name = 'parts';
  const select = $('#car-section-select');
  if (select) select.value = name;
  document.querySelectorAll('.tabpane').forEach((p) => p.classList.add('hidden'));
  const pane = $('#tab-' + name);
  if (pane) pane.classList.remove('hidden');
  applyCarCollapses();
}
const carSectionSelect = $('#car-section-select');
if (carSectionSelect) carSectionSelect.addEventListener('change', () => showCarSection(carSectionSelect.value));

setupCarForm($('#add-car-form'));
setupCarForm($('#edit-car-form'));

// ---- Registration lookup (Add Car) --------------------------------------
// Types a UK reg, calls GET /api/lookup/reg, and fills in what the
// official sources return: make, year, colour and registration from
// DVLA, and the model from the DVSA MOT History API when its
// credentials are set (see README "Registration lookup"). Neither
// source returns trim, so that is always picked by hand from the
// dropdown — the lookup never invents it. Fuel / engine / tax / MOT
// details from DVLA are shown in the status line and, if the notes
// box is empty, added there too.
async function lookupReg() {
  const input = $('#reg-lookup-input');
  const btn = $('#reg-lookup-btn');
  const status = $('#reg-lookup-status');
  const reg = (input.value || '').trim();
  if (!reg) { status.textContent = 'Type a registration first.'; return; }
  btn.disabled = true;
  btn.textContent = 'Looking up…';
  status.textContent = 'Looking up ' + reg.toUpperCase() + ' with DVLA…';
  try {
    const data = await api('/api/lookup/reg?reg=' + encodeURIComponent(reg));
    const form = $('#add-car-form');
    if (data.make) form._setVehicle({ make: data.make, model: data.model || '', year: data.year || '' });
    else if (data.year) form.elements.year.value = String(data.year);
    // DVLA gives capacity + fuel, e.g. "1.6 Petrol" — fill the engine
    // dropdown with it (the user can change it before saving).
    if (data.engine_type) form._setEngine(data.engine_type);
    form.elements.registration.value = data.registration || reg.toUpperCase().replace(/\s+/g, '');
    if (data.colour) form.elements.colour.value = data.colour;
    const bits = [];
    if (data.fuel_type) bits.push(data.fuel_type);
    if (data.engine_capacity_cc) bits.push(data.engine_capacity_cc + 'cc');
    if (data.tax_status) bits.push('Tax: ' + data.tax_status);
    if (data.mot_status) bits.push('MOT: ' + data.mot_status + (data.mot_expiry_date ? ' until ' + data.mot_expiry_date : ''));
    // Keep the DVLA MOT expiry / tax due dates with the form, so
    // they are stored on the car when it is saved and show up as
    // MOT and Tax reminders automatically. Nothing is invented —
    // only dates DVLA actually returned are kept.
    form._lookupDates = {
      mot_expiry_date: data.mot_expiry_date || null,
      tax_due_date: data.tax_due_date || null,
    };
    const found = [data.make, data.model, data.year, data.colour].filter(Boolean).join(' · ');
    status.textContent = 'Found: ' + (found || 'vehicle') + (bits.length ? ' — DVLA: ' + bits.join(', ') + '.' : '.') +
      ' ' + (data.note || 'Trim still needs picking — no source returns trim, pick it below and check everything before saving.');
    if (!form.elements.notes.value.trim() && bits.length) {
      form.elements.notes.value = 'DVLA: ' + bits.join(', ') + '.';
    }
  } catch (e) {
    status.textContent = e.message;
  } finally {
    btn.disabled = false;
    btn.textContent = 'Look up';
  }
}
$('#reg-lookup-btn').onclick = lookupReg;
$('#reg-lookup-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); lookupReg(); }
});
$('#show-add-car').onclick = () => $('#add-car-form').classList.toggle('hidden');
$('#add-car-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const body = Object.fromEntries(f.entries());
  delete body.make_other; delete body.model_other; delete body.engine_other; delete body.trim_other;
  Object.assign(body, e.target._vehicleBody());
  // DVLA MOT expiry / tax due dates from the lookup box, if one ran.
  if (e.target._lookupDates) Object.assign(body, e.target._lookupDates);
  try {
    const car = await api('/api/cars', 'POST', body);
    selectedCarId = car.id;
    e.target.reset(); e.target.classList.add('hidden');
    e.target._lookupDates = null;
    loadCars();
  } catch (err) { alert(err.message); }
});

$('#edit-car').onclick = () => {
  const car = cars.find((c) => c.id === selectedCarId);
  const f = $('#edit-car-form');
  f.classList.toggle('hidden');
  f._setVehicle(car);
  for (const k of ['power_ps', 'registration', 'colour', 'notes']) {
    f.elements[k].value = car[k] ?? '';
  }
};
$('#edit-car-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const body = Object.fromEntries(f.entries());
  delete body.make_other; delete body.model_other; delete body.engine_other; delete body.trim_other;
  Object.assign(body, e.target._vehicleBody());
  try {
    await api('/api/cars/' + selectedCarId, 'PATCH', body);
    e.target.classList.add('hidden');
    loadCars();
  } catch (err) { alert(err.message); }
});
$('#delete-car').onclick = async () => {
  if (!confirm('Delete this car and all its parts, plans and maintenance records? This can\u2019t be undone.')) return;
  await api('/api/cars/' + selectedCarId, 'DELETE');
  selectedCarId = null;
  loadCars();
};

// ---- Import parts from a notepad list ------------------------------------
// Paste or upload a list, one part per line. The parser is forgiving but
// never invents anything: a price, status or category is only set when
// the text actually says so — anything missing stays blank / default.
const IMPORT_CATEGORIES = ['Engine', 'Suspension', 'Brakes', 'Wheels & tyres', 'Exhaust', 'Intake', 'Exterior', 'Interior', 'Drivetrain', 'Electrical', 'Diagnostics', 'Other'];
const IMPORT_STATUS_WORDS = { watching: 'watching', wanted: 'wanted', ordered: 'ordered', delivered: 'delivered', fitted: 'fitted', installed: 'fitted' };
let importRows = [];

// A price token: "£800", "GBP 800", or a bare number like "800" / "1,200.50".
// Returns pence, or null when the token is not a price.
function parseImportPriceToken(token) {
  const t = String(token || '').trim();
  let m = t.match(/^£\s*([\d,]+(?:\.\d{1,2})?)$/) || t.match(/^gbp\s+([\d,]+(?:\.\d{1,2})?)$/i) || t.match(/^([\d,]+(?:\.\d{1,2})?)$/);
  if (!m) return null;
  const pence = Math.round(parseFloat(m[1].replace(/,/g, '')) * 100);
  return Number.isFinite(pence) && pence >= 0 ? pence : null;
}

// Parse one line into { row } or { skipped, reason }. defaultStatus /
// defaultCategory come from the panel; a status or category written in
// the line itself wins over the defaults.
function parseImportLine(rawLine, defaultStatus, defaultCategory) {
  let line = String(rawLine || '').trim();
  if (!line) return null; // blank lines are ignored, not skipped
  if (/£(?!\s*\d)/.test(line)) return { skipped: rawLine, reason: 'Price looks incomplete (£ with no amount)' };

  let name = line, pricePence = null, status = defaultStatus || 'watching', category = defaultCategory || null;
  // Pull a £ price out of the whole line first — before any splitting —
  // so a thousands separator ("£1,200.50") is never mistaken for a
  // comma-separated field.
  const poundFirst = line.match(/£\s*([\d,]+(?:\.\d{1,2})?)/);
  if (poundFirst) { pricePence = Math.round(parseFloat(poundFirst[1].replace(/,/g, '')) * 100); line = line.replace(poundFirst[0], ' '); }

  const takePrice = (seg) => { const p = parseImportPriceToken(seg); if (p !== null && pricePence === null) { pricePence = p; return true; } return false; };
  const takeStatus = (seg) => {
    const w = seg.replace(/^[([]|[)\]]$/g, '').trim().toLowerCase();
    if (IMPORT_STATUS_WORDS[w]) { status = IMPORT_STATUS_WORDS[w]; return true; }
    return false;
  };

  // Split "Name, 200, fitted" / "Name - 800 - fitted" into segments;
  // a plain line stays one segment and is handled below. Extra segments
  // that are neither a price, a status nor a category are part of the
  // name, rejoined with the same separator that was in the text.
  const useCommas = line.includes(',');
  const segments = useCommas
    ? line.split(',').map((s) => s.trim()).filter(Boolean)
    : (/\s+[-–—]\s+/.test(line) ? line.split(/\s+[-–—]\s+/).map((s) => s.trim()).filter(Boolean) : [line]);
  const joiner = useCommas ? ', ' : ' — ';
  if (segments.length > 1) {
    name = segments[0];
    for (const seg of segments.slice(1)) {
      if (takeStatus(seg) || takePrice(seg)) continue;
      const cat = IMPORT_CATEGORIES.find((c) => c.toLowerCase() === seg.toLowerCase());
      if (cat) { category = cat; continue; }
      name += joiner + seg; // an extra bit of the name, e.g. "sports cat"
    }
  } else {
    // Single segment: a bare number at the very end ("Coilovers 200").
    // Numbers that are part of the name — "Stage 1", "205/45R17",
    // "1.6 Turbo" — are never treated as prices: they are mid-line,
    // tiny, or not a bare trailing number.
    if (pricePence === null) {
      const tail = line.match(/\s(\d[\d,]*(?:\.\d{1,2})?)\s*$/);
      if (tail) {
        const amount = parseFloat(tail[1].replace(/,/g, ''));
        const before = line.slice(0, tail.index).trim().split(/\s+/).pop()?.toLowerCase();
        if (amount >= 10 && !['stage', 'mk', 'mark', 'version', 'v'].includes(before)) {
          pricePence = Math.round(amount * 100); line = line.slice(0, tail.index);
        }
      }
    }
    // …and a status word at the start, end, or in brackets.
    const paren = line.match(/\((fitted|delivered|ordered|wanted|watching|installed)\)/i);
    if (paren) { status = IMPORT_STATUS_WORDS[paren[1].toLowerCase()]; line = line.replace(paren[0], ' '); }
    const trailing = line.match(/\b(fitted|delivered|ordered|wanted|watching|installed)\s*$/i);
    if (trailing) { status = IMPORT_STATUS_WORDS[trailing[1].toLowerCase()]; line = line.slice(0, trailing.index); }
    else {
      const leading = line.match(/^(fitted|delivered|ordered|wanted|watching|installed)\b\s*[-–—]?\s*/i);
      if (leading) { status = IMPORT_STATUS_WORDS[leading[1].toLowerCase()]; line = line.slice(leading[0].length); }
    }
    name = line;
  }

  // Safety net for multi-segment lines where the price or status sat in
  // the first segment ("Fitted coilovers, £800"): pull them out of the
  // name the same way. Harmless on single-segment lines — already done.
  if (pricePence === null) {
    const pound = name.match(/£\s*([\d,]+(?:\.\d{1,2})?)/);
    if (pound) { pricePence = Math.round(parseFloat(pound[1].replace(/,/g, '')) * 100); name = name.replace(pound[0], ' '); }
    else {
      const tail = name.match(/\s(\d[\d,]*(?:\.\d{1,2})?)\s*$/);
      if (tail) {
        const amount = parseFloat(tail[1].replace(/,/g, ''));
        const before = name.slice(0, tail.index).trim().split(/\s+/).pop()?.toLowerCase();
        if (amount >= 10 && !['stage', 'mk', 'mark', 'version', 'v'].includes(before)) {
          pricePence = Math.round(amount * 100); name = name.slice(0, tail.index);
        }
      }
    }
  }
  const parenName = name.match(/\((fitted|delivered|ordered|wanted|watching|installed)\)/i);
  if (parenName) { status = IMPORT_STATUS_WORDS[parenName[1].toLowerCase()]; name = name.replace(parenName[0], ' '); }
  const trailingName = name.match(/\b(fitted|delivered|ordered|wanted|watching|installed)\s*$/i);
  if (trailingName) { status = IMPORT_STATUS_WORDS[trailingName[1].toLowerCase()]; name = name.slice(0, trailingName.index); }
  else {
    const leadingName = name.match(/^(fitted|delivered|ordered|wanted|watching|installed)\b\s*[-–—]?\s*/i);
    if (leadingName) { status = IMPORT_STATUS_WORDS[leadingName[1].toLowerCase()]; name = name.slice(leadingName[0].length); }
  }

  name = name.replace(/\(\s*\)/g, '').replace(/[\s,;–—-]+$/g, '').replace(/^[\s,;–—-]+/g, '').replace(/\s+/g, ' ').trim();
  if (!name || /^[^A-Za-z0-9]+$/.test(name)) return { skipped: rawLine, reason: 'No part name left in this line' };
  return { row: { name, price_pence: pricePence, status, category, selected: true } };
}

function parseImportText(text, defaultStatus, defaultCategory) {
  const rows = [], skipped = [];
  for (const rawLine of String(text || '').split(/\r?\n/)) {
    if (!rawLine.trim()) continue;
    const parsed = parseImportLine(rawLine, defaultStatus, defaultCategory);
    if (!parsed) continue;
    if (parsed.row) rows.push(parsed.row);
    else skipped.push(parsed);
  }
  return { rows, skipped };
}

const IMPORT_EXAMPLE = [
  'Milltek cat-back system — £800 — fitted',
  'HSD Dualtech Coilovers, 200, fitted',
  'Fx-001 alloys £800',
  '4D number plates',
  'Stage 2 tune — TRS, £240, wanted',
].join('\n');

function renderImportPreview() {
  const text = $('#import-text').value;
  const { rows, skipped } = parseImportText(text, $('#import-default-status').value, $('#import-default-category').value || null);
  importRows = rows;
  const partsWord = (n) => n + (n === 1 ? ' part' : ' parts');
  $('#import-summary').textContent = text.trim()
    ? `${partsWord(rows.length)} ready to import${skipped.length ? `, ${skipped.length} line${skipped.length === 1 ? '' : 's'} skipped` : ''}.`
    : 'Paste or upload a list to see a preview.';
  const tableHtml = rows.length ? `<div class="import-preview-scroll"><table class="admin-table import-table">
      <thead><tr><th></th><th>Part</th><th>Price</th><th>Status</th></tr></thead>
      <tbody>${rows.map((r, i) => `<tr>
        <td><input type="checkbox" data-import-row="${i}" ${r.selected ? 'checked' : ''}></td>
        <td>${esc(r.name)}${r.category ? `<div class="meta">${esc(r.category)}</div>` : ''}</td>
        <td>${gbp(r.price_pence)}</td><td>${esc(r.status)}</td></tr>`).join('')}
      </tbody></table></div>` : '';
  const skippedHtml = skipped.length ? `<p class="muted">Skipped lines — fix these in the text above if you want them added:</p><ul class="import-skipped">${
      skipped.map((s) => `<li>${esc(s.skipped)} — ${esc(s.reason)}</li>`).join('')}</ul>` : '';
  $('#import-preview').innerHTML = tableHtml + skippedHtml;
  document.querySelectorAll('[data-import-row]').forEach((box) => {
    box.onchange = () => { importRows[Number(box.dataset.importRow)].selected = box.checked; renderImportSummaryOnly(); };
  });
  $('#import-confirm').disabled = !rows.some((r) => r.selected);
}

function renderImportSummaryOnly() {
  const n = importRows.filter((r) => r.selected).length;
  $('#import-summary').textContent = `${n} part${n === 1 ? '' : 's'} selected to import.`;
  $('#import-confirm').disabled = n === 0;
}

$('#show-import-parts').onclick = () => {
  const panel = $('#import-parts-panel');
  panel.classList.toggle('hidden');
  if (!panel.classList.contains('hidden')) { $('#add-part-form').classList.add('hidden'); renderImportPreview(); $('#import-text').focus(); }
};
$('#import-cancel').onclick = () => { $('#import-parts-panel').classList.add('hidden'); $('#import-text').value = ''; $('#import-file').value = ''; $('#import-status').textContent = ''; renderImportPreview(); };
$('#import-example').onclick = () => { $('#import-text').value = IMPORT_EXAMPLE; renderImportPreview(); };
$('#import-text').addEventListener('input', renderImportPreview);
$('#import-default-status').addEventListener('change', renderImportPreview);
$('#import-default-category').addEventListener('change', renderImportPreview);
$('#import-file').addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  if (file.size > 256 * 1024) { $('#import-status').textContent = 'That file is too big — keep it under 256 KB.'; return; }
  const reader = new FileReader();
  reader.onload = () => { $('#import-text').value = String(reader.result || ''); renderImportPreview(); };
  reader.onerror = () => { $('#import-status').textContent = 'Could not read that file — try pasting the list instead.'; };
  reader.readAsText(file);
});
$('#import-confirm').onclick = async () => {
  const selected = importRows.filter((r) => r.selected).map((r) => ({ name: r.name, price_pence: r.price_pence, status: r.status, category: r.category }));
  if (!selected.length) { alert('Tick at least one part in the preview first.'); return; }
  const btn = $('#import-confirm');
  btn.disabled = true;
  try {
    const res = await api(`/api/cars/${selectedCarId}/parts/bulk`, 'POST', { parts: selected });
    $('#import-status').textContent = `Added ${res.added} part${res.added === 1 ? '' : 's'} to the tracker.`;
    $('#import-text').value = ''; $('#import-file').value = '';
    renderImportPreview();
    loadSelected();
  } catch (err) { alert(err.message); }
  finally { btn.disabled = false; }
};

$('#show-add-part').onclick = () => $('#add-part-form').classList.toggle('hidden');
$('#add-part-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const body = Object.fromEntries(f.entries());
  body.price_pence = body.price ? Math.round(parseFloat(body.price) * 100) : null;
  delete body.price;
  body.plan_id = body.plan_id ? Number(body.plan_id) : null;
  try {
    await api(`/api/cars/${selectedCarId}/parts`, 'POST', body);
    e.target.reset(); e.target.classList.add('hidden');
    loadSelected();
  } catch (err) { alert(err.message); }
});
$('#part-search').addEventListener('input', renderParts);
$('#part-filter-status').addEventListener('change', renderParts);
$('#part-filter-category').addEventListener('change', renderParts);

$('#show-add-plan').onclick = () => $('#add-plan-form').classList.toggle('hidden');
$('#add-plan-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const body = Object.fromEntries(f.entries());
  body.est_cost_pence = body.est_cost ? Math.round(parseFloat(body.est_cost) * 100) : null;
  delete body.est_cost;
  try {
    await api(`/api/cars/${selectedCarId}/plans`, 'POST', body);
    e.target.reset(); e.target.classList.add('hidden');
    loadSelected();
  } catch (err) { alert(err.message); }
});

// ---- Maintenance form -----------------------------------------------------
// The same form adds a record or edits one: startEditMaintenance fills
// it and sets editingMaintId; submitting with no id creates a record.
$('#show-add-maint').onclick = () => {
  const form = $('#add-maint-form');
  if (form.classList.contains('hidden')) resetMaintForm();
  form.classList.toggle('hidden');
};
document.querySelector('#add-maint-form select[name="oil_type"]').addEventListener('change', (e) => {
  const other = document.querySelector('#add-maint-form input[name="oil_type_other"]');
  const isOther = e.target.value === 'Other';
  other.classList.toggle('hidden', !isOther);
  if (!isOther) other.value = '';
});
$('#add-maint-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = maintFormBody(e.target);
  try {
    if (editingMaintId) {
      await api('/api/maintenance/' + editingMaintId, 'PATCH', body);
    } else {
      await api(`/api/cars/${selectedCarId}/maintenance`, 'POST', body);
    }
    e.target.reset();
    e.target.classList.add('hidden');
    resetMaintForm();
    loadSelected();
  } catch (err) { alert(err.message); }
});

$('#find-service-kits').onclick = renderServiceKits;

$('#finder-by-part').onclick = () => {
  const part = $('#finder-part').value.trim();
  const pickedId = Number($('#finder-car-select').value || 0);
  const pickedCar = pickedId ? cars.find((c) => c.id === pickedId) : null;
  const carText = pickedCar ? carSearchLabel(pickedCar) : '';
  if (!part) { alert('Type a part name first.'); return; }
  showFinderResults('Search: ' + part, [carText ? carText + ' ' + part : part]);
};

// ---- Boot -----------------------------------------------------------------
(async function boot() {
  if (location.pathname === '/reset-password') {
    showResetView(new URLSearchParams(location.search).get('token') || '');
    return;
  }
  const shareMatch = location.pathname.match(/^\/share\/([A-Za-z0-9]+)$/);
  if (shareMatch) { loadShare(shareMatch[1]); return; }
  if (location.pathname === '/admin') {
    try {
      const user = await api('/api/auth/me');
      currentUser = user;
      $('#user-bar').classList.remove('hidden');
      setUserIdentity(user);
      closeUserMenu();
      $('#admin-link').classList.toggle('hidden', !user.is_admin);
      loadAdmin();
    } catch (e) {
      showAuth();
    }
    return;
  }
  if (location.pathname === '/profile') {
    try {
      const user = await api('/api/auth/me');
      showProfileView(user);
    } catch (e) {
      showAuth();
    }
    return;
  }
  const mapMatch = location.pathname === '/map';
  if (mapMatch) {
    try {
      const user = await api('/api/auth/me');
      showMapView(user);
    } catch (e) {
      showAuth();
    }
    return;
  }
  if (location.pathname === '/gallery') {
    try {
      const user = await api('/api/auth/me');
      showGalleryView(user);
    } catch (e) {
      showAuth();
    }
    return;
  }
  if (location.pathname === '/feed') {
    try {
      const user = await api('/api/auth/me');
      showFeedView(user);
    } catch (e) {
      showAuth();
    }
    return;
  }
  const groupsMatch = location.pathname.match(/^\/groups(?:\/(\d+))?$/);
  if (groupsMatch) {
    try {
      const user = await api('/api/auth/me');
      showGroupsView(user, groupsMatch[1] ? Number(groupsMatch[1]) : null);
    } catch (e) {
      showAuth();
    }
    return;
  }
  try {
    const user = await api('/api/auth/me');
    showApp(user);
    loadCars();
  } catch (e) {
    showAuth();
  }
})();
