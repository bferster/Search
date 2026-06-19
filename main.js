/**
 * Verité Source Search - Main Logic
 */

// Initialize Virtual Grids
let sourceGrid, resultsGrid;

// --- CONFIG & STATE ---
const SOURCES = {
	"ALB-CN-1870": { name: "Albemarle 1870 Census", url: "https://docs.google.com/spreadsheets/d/1BvrDE7-hJ-qUnTlZXw4fX1AcphGtdYjr9opJy2d-5Hg/export?format=csv" },
	"ALB-CN-1880": { name: "Albemarle 1880 Census", url: "https://docs.google.com/spreadsheets/d/1W4Z4mu9LqnrxUhpAi5r2nxJgNFW2HLUhMbAohDzR7Qo/export?format=csv" },
	"ALB-FG": { name: "Albemarle Find-A-Grave Records", url: "https://docs.google.com/spreadsheets/d/1zU5MIzmXrO6dDoxBu0VaE1Wc1Ihwh56BIJhSCPPxqT4/export?format=csv" },
	"ALB-FL": { name: "Albemarle Freedmans List", url: "https://docs.google.com/spreadsheets/d/1tK11JhWHcsSSh5YNsxVJWnUwgJ2mn99FJyBo95vcXt8/export?format=csv" },
	"ALB-VR": { name: "Albemarle Vital Records", url: "https://docs.google.com/spreadsheets/d/1jeJ_oBYrJVwSCEnkb26Cixy50SD0ghWqFLyCr2MciSQ/export?format=csv" },
	"ALB-FRB": { name: "Albemarle Free Black Records", url: "https://docs.google.com/spreadsheets/d/1BLkM18o7wF30uoV8j9gerlM9AGro1ucZAwjjBNNswa0/export?format=csv" },
	"ALB-SS-1850": { name: "Albemarle 1850 Slave Census", url: "https://docs.google.com/spreadsheets/d/1Jf2zsFW_sh-QVmwhJUD8SNamu-kflhqPONJky04_zmg/export?format=csv" },
	"ALB-SS-1860": { name: "Albemarle 1860 Slave Census", url: "https://docs.google.com/spreadsheets/d/1c4Dn747B-rRbK8_x0H78XmddksnGECLLj_xuaP_6zg8/export?format=csv" },
	"ALB-CH": { name: "Albemarle Church Records", url: "https://docs.google.com/spreadsheets/d/1f9A99ZuJHJt8zCakNgLdniIOpiYkf1uIAKmnaJ4Ax40/export?format=csv" }
};

let currentSourceData = [];
let resultsData = [];
let headers = [];

// --- UTILS ---

function showLoading(show) {
	document.getElementById('loading-overlay').style.display = show ? 'flex' : 'none';
}

// Jaro-Winkler Algorithm
function jaroWinkler(s1, s2) {
	if (!s1 || !s2) return 0;
	if (s1 === s2) return 1.0;

	const len1 = s1.length;
	const len2 = s2.length;
	const maxDist = Math.floor(Math.max(len1, len2) / 2) - 1;

	let common = 0;
	let matches1 = new Array(len1).fill(false);
	let matches2 = new Array(len2).fill(false);

	for (let i = 0; i < len1; i++) {
		for (let j = Math.max(0, i - maxDist); j < Math.min(len2, i + maxDist + 1); j++) {
			if (!matches2[j] && s1[i] === s2[j]) {
				matches1[i] = true;
				matches2[j] = true;
				common++;
				break;
			}
		}
	}

	if (common === 0) return 0;

	let transpositions = 0;
	let k = 0;
	for (let i = 0; i < len1; i++) {
		if (matches1[i]) {
			while (!matches2[k]) k++;
			if (s1[i] !== s2[k]) transpositions++;
			k++;
		}
	}

	const jaro = (common / len1 + common / len2 + (common - transpositions / 2) / common) / 3;

	// Winkler adjustment
	let prefix = 0;
	for (let i = 0; i < Math.min(len1, len2, 4); i++) {
		if (s1[i] === s2[i]) prefix++;
		else break;
	}

	return jaro + prefix * 0.1 * (1 - jaro);
}

// NYSIIS Algorithm
function nysiis(name) {
	if (!name) return "";
	let s = name.replace(/[^A-Z]/gi, '').toUpperCase();
	if (!s) return "";

	// 2. Start of name
	if (s.startsWith("MAC")) s = "MC" + s.substring(3);
	else if (s.startsWith("KN")) s = "N" + s.substring(2);
	else if (s.startsWith("SCH")) s = "S" + s.substring(3);

	// 3. End of name
	if (s.endsWith("EE") || s.endsWith("IE")) s = s.substring(0, s.length - 2) + "Y";
	const end3b = ["DT", "RT", "RD", "NT", "ND"];
	if (end3b.includes(s.substring(s.length - 2))) s = s.substring(0, s.length - 2) + "D";
	if (s.endsWith("S") || s.endsWith("A")) s = s.substring(0, s.length - 1);

	// 4. Within name
	let res = s[0];
	for (let i = 1; i < s.length; i++) {
		let char = s[i];
		if ("AEIOU".includes(char)) char = "A";
		else if (char === "Q") char = "G";
		else if (char === "Z") char = "S";
		else if (char === "M") char = "N";
		else if (char === "P" && s[i + 1] === "H") { char = "F"; i++; }
		else if (char === "K") char = "C";
		else if (char === "H") {
			const prev = s[i - 1] || "";
			const next = s[i + 1] || "";
			if (!"AEIOU".includes(prev) && !"AEIOU".includes(next)) continue;
		}
		else if (char === "W") {
			const prev = s[i - 1] || "";
			if ("AEIOU".includes(prev)) continue;
		}

		// 5. Collapse duplicates
		if (char !== res[res.length - 1]) res += char;
	}
	return res;
}

function normalizeFirstName(name) {
	if (!name) return "";
	let clean = name.replace(/[^a-zA-Z]/g, '').toUpperCase();

	const map = {
		// William
		"WM": "WILLIAM", "BILL": "WILLIAM", "BILLY": "WILLIAM",
		"WILL": "WILLIAM", "WILLY": "WILLIAM", "WILLIE": "WILLIAM",

		// Robert
		"ROBT": "ROBERT", "ROB": "ROBERT", "BOB": "ROBERT",
		"BOBBY": "ROBERT", "ROBBIE": "ROBERT",

		// James
		"JAS": "JAMES", "JIM": "JAMES", "JIMMY": "JAMES", "JAMIE": "JAMES",

		// Charles
		"CHAS": "CHARLES", "CHARLIE": "CHARLES", "CHUCK": "CHARLES", "CARL": "CHARLES",

		// Thomas
		"THOS": "THOMAS", "TOM": "THOMAS", "TOMMY": "THOMAS",

		// John
		"JNO": "JOHN", "JON": "JOHN", "JACK": "JOHN", "JACKIE": "JOHN",
		"JONNY": "JOHN", "JOHNNY": "JOHN",

		// Daniel
		"DAN": "DANIEL", "DANNY": "DANIEL",

		// Edward
		"ED": "EDWARD", "EDDIE": "EDWARD", "NED": "EDWARD", "TED": "EDWARD", "TEDDY": "EDWARD",

		// George
		"GEO": "GEORGE",

		// Joseph
		"JOS": "JOSEPH", "JOE": "JOSEPH", "JOEY": "JOSEPH",

		// Samuel
		"SAM": "SAMUEL", "SAMMY": "SAMUEL",

		// Alexander
		"ALEX": "ALEXANDER", "ALECK": "ALEXANDER", "ALEC": "ALEXANDER",
		"SANDY": "ALEXANDER",

		// Patrick
		"PAT": "PATRICK", "PADDY": "PATRICK",

		// Matthew
		"MATT": "MATTHEW", "MAT": "MATTHEW",

		// Michael
		"MIKE": "MICHAEL", "MICK": "MICHAEL", "MICKEY": "MICHAEL",
		"MICH": "MICHAEL",

		// David
		"DAVE": "DAVID", "DAVEY": "DAVID", "DAVY": "DAVID",

		// Christopher
		"CHRIS": "CHRISTOPHER", "KIT": "CHRISTOPHER",

		// Richard
		"RICH": "RICHARD", "RICK": "RICHARD", "DICK": "RICHARD",
		"RICHD": "RICHARD", "DICKY": "RICHARD",

		// Henry
		"HARRY": "HENRY", "HAL": "HENRY", "HEN": "HENRY",

		// Benjamin
		"BEN": "BENJAMIN", "BENNY": "BENJAMIN", "BENJ": "BENJAMIN",

		// Frederick
		"FRED": "FREDERICK", "FREDDY": "FREDERICK", "FREDK": "FREDERICK",

		// Francis
		"FRANK": "FRANCIS", "FRAN": "FRANCIS", "FRAS": "FRANCIS",

		// Andrew
		"ANDY": "ANDREW",

		// Anthony
		"TONY": "ANTHONY", "ANT": "ANTHONY",

		// Arthur
		"ART": "ARTHUR", "ARTIE": "ARTHUR",

		// Albert
		"AL": "ALBERT", "ALB": "ALBERT",

		// Alfred
		"ALF": "ALFRED", "ALFIE": "ALFRED",

		// Walter
		"WALT": "WALTER", "WALLY": "WALTER",

		// Peter
		"PETE": "PETER",

		// Stephen/Steven
		"STEVE": "STEPHEN", "STEPH": "STEPHEN",

		// Nicholas
		"NICK": "NICHOLAS", "NICKY": "NICHOLAS",

		// Nathaniel
		"NAT": "NATHANIEL", "NATE": "NATHANIEL", "NATHL": "NATHANIEL",

		// Abraham
		"ABE": "ABRAHAM",

		// Isaac
		"IKE": "ISAAC",

		// Elijah
		"LI": "ELIJAH", "LIJE": "ELIJAH",

		// Emanuel / Emmanuel
		"MANNY": "EMANUEL", "MANUEL": "EMANUEL",

		// Harvey
		"HARV": "HARVEY",

		// Lewis / Louis
		"LEW": "LEWIS",

		// Moses
		"MOSE": "MOSES",

		// Solomon
		"SOL": "SOLOMON",

		// Tobias
		"TOBY": "TOBIAS",

		// Jeremiah
		"JERRY": "JEREMIAH", "JER": "JEREMIAH",

		// Ezekiel
		"ZEKE": "EZEKIEL",

		// Cornelius
		"NEIL": "CORNELIUS", "CORN": "CORNELIUS",

		// Bartholomew
		"BART": "BARTHOLOMEW",

		// Edmund
		"ED": "EDMUND",  // overlaps with Edward — order-dependent; keep Edward last if you split

		// Archibald
		"ARCH": "ARCHIBALD", "ARCHIE": "ARCHIBALD",

		// Augustus
		"GUS": "AUGUSTUS",

		// Ambrose
		"AMB": "AMBROSE",

		// Zachariah / Zachary
		"ZACH": "ZACHARIAH", "ZACK": "ZACHARIAH",

		// ---------- Female names ----------

		// Elizabeth
		"LIZ": "ELIZABETH", "LIZZIE": "ELIZABETH", "LIZZY": "ELIZABETH",
		"BETH": "ELIZABETH", "BETTY": "ELIZABETH", "BETTE": "ELIZABETH",
		"BESS": "ELIZABETH", "BESSIE": "ELIZABETH", "ELIZA": "ELIZABETH",
		"ELIZ": "ELIZABETH", "LIBBY": "ELIZABETH",

		// Mary
		"MOLLY": "MARY", "POLLY": "MARY", "MAE": "MARY", "MAMIE": "MARY",

		// Margaret
		"MAG": "MARGARET", "MAGGIE": "MARGARET", "MEG": "MARGARET",
		"PEGGY": "MARGARET", "MARG": "MARGARET", "MARGT": "MARGARET",
		"RITA": "MARGARET",

		// Catherine / Katherine
		"KATE": "CATHERINE", "KATIE": "CATHERINE", "KIT": "CATHERINE",
		"KITTY": "CATHERINE", "KATH": "CATHERINE",

		// Sarah
		"SARA": "SARAH", "SALLY": "SARAH", "SAL": "SARAH",

		// Susan / Susannah
		"SUE": "SUSAN", "SUSIE": "SUSAN", "SUSY": "SUSAN",
		"SUSY": "SUSANNAH", "SUSA": "SUSANNAH",

		// Ann / Anne / Hannah
		"ANNIE": "ANN", "ANNA": "ANN", "NAN": "ANN", "NANNY": "ANN",
		"HANNA": "HANNAH",

		// Martha
		"MART": "MARTHA", "MATTIE": "MARTHA",

		// Rebecca
		"BECCA": "REBECCA", "BECKY": "REBECCA",

		// Caroline / Carolina
		"CARRIE": "CAROLINE", "CAROL": "CAROLINE",

		// Eleanor
		"NELL": "ELEANOR", "NELLIE": "ELEANOR", "NORA": "ELEANOR",

		// Frances
		"FANNY": "FRANCES",

		// Harriet
		"HATTIE": "HARRIET",

		// Louisa
		"LOU": "LOUISA", "LULA": "LOUISA",

		// Matilda
		"TILLY": "MATILDA", "TILLIE": "MATILDA",

		// Virginia
		"GINNY": "VIRGINIA",

		// Lavinia
		"VINA": "LAVINIA", "VINEY": "LAVINIA",

		// Priscilla
		"PRISSY": "PRISCILLA", "CILLA": "PRISCILLA",

		// Delilah
		"DELIA": "DELILAH", "LILA": "DELILAH",

		// Lucinda
		"LUCY": "LUCINDA",

		// Phillis / Phyllis (common in enslaved records)
		"PHILLIS": "PHYLLIS",

		// Minerva
		"MINNIE": "MINERVA",
	};

	return map[clean] || clean;
}

// --- GRID RENDERING ---

function initGrids() {
	sourceGrid = new VirtualGrid('source-display-pane', 'source-header', 'source-body', 'source-label', {
		onSort: (field, direction) => sortData('source', field, direction)
	});
	resultsGrid = new VirtualGrid('results-display-pane', 'results-header', 'results-body', 'results-label', {
		onSort: (field, direction) => sortData('results', field, direction)
	});
}

async function loadSource(sourceId) {
	const source = SOURCES[sourceId];
	if (!source) return;

	showLoading(true);
	try {
		const response = await fetch(source.url);
		if (!response.ok) throw new Error("Failed to fetch source.");

		const csvData = await response.text();
		const rows = parseCSV(csvData);

		if (rows.length === 0) throw new Error("Empty source data.");

		headers = rows[0];
		currentSourceData = rows.slice(1);

		sourceGrid.setData(headers, currentSourceData, source.name);
		generateSearchFields(headers);
	} catch (err) {
		console.error(err);
		alert(`Failed to load source: ${err.message}. Showing mock data instead.`);
		// Fallback to mock
		const mockData = generateMockData(source.name, 1000);
		headers = mockData[0];
		currentSourceData = mockData.slice(1);
		sourceGrid.setData(headers, currentSourceData, source.name);
		generateSearchFields(headers);
	} finally {
		showLoading(false);
	}
}

function parseCSV(text) {
	const lines = text.split(/\r?\n/);
	return lines.map(line => {
		// Simple CSV parser handling quotes
		const result = [];
		let cur = "";
		let inQuotes = false;
		for (let char of line) {
			if (char === '"') inQuotes = !inQuotes;
			else if (char === ',' && !inQuotes) {
				result.push(cur.trim());
				cur = "";
			} else {
				cur += char;
			}
		}
		result.push(cur.trim());
		return result;
	}).filter(r => r.length > 1 || r[0] !== "");
}

function generateMockData(sourceName, rowCount = 500) {
	const baseHeaders = ["ID", "first_name", "last_name", "age", "gender", "race", "occupation", "birth_year"];
	if (sourceName.includes("Slave")) {
		baseHeaders.push("owner_first", "owner_last");
	}

	const data = [baseHeaders];
	for (let i = 1; i <= rowCount; i++) {
		const row = baseHeaders.map(h => {
			if (h === "ID") return i;
			if (h === "first_name") return ["William", "Robert", "James", "Mary", "Sarah", "Jane", "Wm", "Robt", "Jas", "Bill", "Bob", "Jim"][Math.floor(Math.random() * 12)];
			if (h === "last_name") return ["Smith", "Jones", "Jefferson", "Madison", "Walker"][Math.floor(Math.random() * 5)];
			if (h === "age") return Math.floor(Math.random() * 80);
			if (h === "gender") return Math.random() > 0.5 ? "M" : "F";
			if (h === "race") return ["W", "B", "M", "I"][Math.floor(Math.random() * 4)];
			if (h === "occupation") return "Farmer";
			if (h === "birth_year") return 1800 + Math.floor(Math.random() * 100);
			if (h === "norm_first_name") return "";
			if (h === "nysiis") return "";
			return "";
		});
		data.push(row);
	}
	return data;
}

function generateSearchFields(headers) {
	const grid = document.getElementById('search-grid');
	grid.innerHTML = '';

	headers.forEach(h => {
		const unit = document.createElement('div');
		unit.className = 'field-unit';

		const label = document.createElement('label');
		label.textContent = h;

		unit.appendChild(label);

		let input;
		if (h === "norm_occupation") {
			input = createSelect(["", "Agriculture", "Food", "Textile", "Leather", "Metal", "Woodwork", "Construction", "Transportation", "Domestic", "Commerce", "Office", "Profession", "Education", "Religion", "Manufacturing", "Extraction", "Government", "Hospitality", "Craftsman", "Laborer"]);
		} else if (h === "gender") {
			input = createSelect(["", "M", "F"]);
		} else if (h === "race") {
			input = createSelect(["", "B", "M", "W", "I"]);
		} else if (h === "norm_race") {
			input = createSelect(["", "B", "W"]);
		} else if (h.includes("norm_first_name") || h.includes("nysiis")) {
			input = createSelect(["", "Y"]);
		} else {
			input = document.createElement('input');
			input.type = 'text';
			input.setAttribute('style', 'border-radius:32px');
		}

		input.dataset.field = h;

		if (h != "line") {
			unit.appendChild(input);
			grid.appendChild(unit);
		}
	});
}


function createSelect(options) {
	const s = document.createElement('select');
	options.forEach(o => {
		const opt = document.createElement('option');
		opt.value = o;
		opt.textContent = o;
		s.setAttribute('style', 'border-radius:32px; min-width:80px');
		s.appendChild(opt);
	});
	return s;
}

// --- NAME FREQUENCY & WEIGHT MODIFIER ---

let firstNameFreq = new Map();
let lastNameFreq = new Map();

function buildNameFrequencies(dataset) {
	const fnIdx = headers.indexOf('first_name');
	const lnIdx = headers.indexOf('last_name');
	firstNameFreq = new Map();
	lastNameFreq = new Map();
	for (const row of dataset) {
		if (fnIdx !== -1 && row[fnIdx]) {
			const fn = String(row[fnIdx]).toLowerCase().trim();
			if (fn) firstNameFreq.set(fn, (firstNameFreq.get(fn) || 0) + 1);
		}
		if (lnIdx !== -1 && row[lnIdx]) {
			const ln = String(row[lnIdx]).toLowerCase().trim();
			if (ln) lastNameFreq.set(ln, (lastNameFreq.get(ln) || 0) + 1);
		}
	}
}

function getNameWeightModifier(name, freqMap) {
	if (!name) return 0;
	const key = name.toLowerCase().trim();
	const count = freqMap.get(key);
	if (count === undefined) return 0;
	if (count <= 5) return +15;  // Very Rare
	if (count <= 20) return +5;   // Uncommon
	if (count <= 100) return 0;    // Average
	if (count <= 500) return -5;   // Common
	return -15;                    // Extremely Common
}

// --- RANKING ALGORITHM ---

function rankSearchResult(row, criteria) {
	let score = 0;

	const get = (field) => {
		const idx = headers.indexOf(field);
		return idx !== -1 ? String(row[idx] ?? '').trim() : '';
	};

	// ---- Name Matching ----
	const cFullName = (criteria['full_name'] || '').trim();
	const cLastName = (criteria['last_name'] || '').trim();
	const cFirstName = (criteria['first_name'] || '').trim();

	const rFullName = get('full_name');
	const rLastName = get('last_name');
	const rFirstName = get('first_name');
	const rNormName = get('norm_name');

	let firstNameMatched = false;
	let lastNameMatched = false;

	if (cFullName) {
		// full_name was specified as a criterion
		if (rFullName.toLowerCase() === cFullName.toLowerCase()) {
			score += 100;
			firstNameMatched = true;
			lastNameMatched = true;
		} else {
			// Try last/first exact match
			const rLast = rLastName.toLowerCase();
			const rFirst = rFirstName.toLowerCase();
			const cLast = cLastName.toLowerCase();
			const cFirst = cFirstName.toLowerCase();
			if (cLast && rLast === cLast && cFirst && rFirst === cFirst) {
				score += 80;
				firstNameMatched = true;
				lastNameMatched = true;
			}
		}
	} else if (cLastName) {
		const rLast = rLastName.toLowerCase();
		const rFirst = rFirstName.toLowerCase();
		const cLast = cLastName.toLowerCase();
		const cFirst = cFirstName.toLowerCase();

		// Compute the criteria norm_name from criteria's first_name (NYSIIS of normalized first)
		const cNormName = nysiis(normalizeFirstName(cFirstName));

		if (rLast === cLast && cFirst && rFirst === cFirst) {
			// last_name identical AND first_name identical
			score += 80;
			firstNameMatched = true;
			lastNameMatched = true;
		} else if (rLast === cLast && cFirst && rNormName && rNormName.toUpperCase() === cNormName) {
			// last_name identical AND norm_name identical in both datasets
			score += 70;
			firstNameMatched = true;
			lastNameMatched = true;
		} else if (rLast === cLast && cFirst && jaroWinkler(rFirst, cFirst) > 0.8) {
			// last_name identical AND first_name JW > 0.8
			score += 60;
			firstNameMatched = true;
			lastNameMatched = true;
		} else if (rLast === cLast && cFirst.length === 1 && rFirst.charAt(0) === cFirst.charAt(0)) {
			// last_name identical AND criteria first_name is a single initial that matches
			score += 40;
			firstNameMatched = true;
			lastNameMatched = true;
		} else if (rLast === cLast && cFirst && rFirst.charAt(0) === cFirst.charAt(0)) {
			// last_name identical AND first initial identical
			score += 20;
			firstNameMatched = true;
			lastNameMatched = true;
		} else if (cFirst && jaroWinkler(rFirst, cFirst) >= 0.85) {
			// first_name JW >= 0.85 (last name not matched)
			score += 20;
			firstNameMatched = true;
		}
	}

	// ---- Common Name Compensation ----
	if (firstNameMatched) {
		score += getNameWeightModifier(cFirstName || rFirstName, firstNameFreq);
	}
	if (lastNameMatched) {
		score += getNameWeightModifier(cLastName || rLastName, lastNameFreq);
	}

	// ---- Birth Year ----
	const cBirthYear = parseInt(criteria['birth_year']);
	const rBirthYear = parseInt(get('birth_year'));
	if (!isNaN(cBirthYear) && !isNaN(rBirthYear)) {
		const diff = Math.abs(cBirthYear - rBirthYear);
		if (diff === 0) score += 50;
		else if (diff <= 2) score += 30;
		else if (diff <= 5) score += 5;
	}

	// ---- Occupation ----
	const cOcc = (criteria['norm_occupation'] || '').toLowerCase();
	const rOcc = get('norm_occupation').toLowerCase();
	if (cOcc && rOcc && cOcc === rOcc) score += 10;

	// ---- Penalties ----
	// Gender mismatch
	const cGender = (criteria['gender'] || '').toUpperCase();
	const rGender = get('gender').toUpperCase();
	if (cGender && rGender && cGender !== rGender) score -= 200;

	// Contradictory birth_place
	const cBP = (criteria['birth_place'] || '').toLowerCase();
	const rBP = get('birth_place').toLowerCase();
	if (cBP && rBP && cBP !== rBP) score -= 50;

	// Race mismatch: B or M in one, W in the other
	const cRace = (criteria['race'] || (criteria['norm_race'] || '')).toUpperCase();
	const rRace = (get('race') || get('norm_race')).toUpperCase();
	if (cRace && rRace) {
		const bmSet = new Set(['B', 'M']);
		if ((bmSet.has(cRace) && rRace === 'W') || (cRace === 'W' && bmSet.has(rRace))) {
			score -= 50;
		}
	}

	return score;
}

// --- SEARCH LOGIC ---

function performSearch() {
	const searchAllVal = document.getElementById('search-all').value.trim().toLowerCase();
	const useJaro = document.getElementById('use-jaro').checked;
	const criteria = {};
	const inputs = document.querySelectorAll('#search-grid input, #search-grid select');
	inputs.forEach(i => {
		if (i.value) criteria[i.dataset.field] = i.value;
	});
	const yearSpan = parseInt(document.getElementById('year-span').value);

	resultsData = currentSourceData.filter(row => {
		// 1. Check "Search all" first if value is provided
		if (searchAllVal) {
			const foundInAnyCol = row.some(colVal => String(colVal).toLowerCase().includes(searchAllVal));
			if (!foundInAnyCol) return false;
		}

		// Pre-calculate NYSIIS and Nickname status if applicable
		const nysiisEnabled = criteria["nysiis_last_name"] === "Y";
		const nicknamesEnabled = criteria["norm_first_name"] === "Y";

		// 2. Check individual field criteria
		for (const fieldName in criteria) {
			const criteriaVal = criteria[fieldName];
			// Skip the "Y" toggles as they are handled within field logic
			if (fieldName === "nysiis" || fieldName === "nysiis_last_name" || fieldName === "norm_first_name") continue;

			const colIdx = headers.indexOf(fieldName);
			if (colIdx === -1) continue;

			const rowVal = String(row[colIdx]);

			// SPECIAL CASE: last_name with NYSIIS
			if (fieldName === "last_name" && nysiisEnabled) {
				const nysiisIdx = headers.indexOf("nysiis");
				const targetNysiis = nysiis(criteriaVal);
				const rowNysiis = nysiisIdx !== -1 ? String(row[nysiisIdx]) : nysiis(rowVal);

				const literalMatch = useJaro
					? jaroWinkler(rowVal.toLowerCase(), criteriaVal.toLowerCase()) >= 0.8
					: rowVal.toLowerCase() === criteriaVal.toLowerCase();
				const nysiisMatch = rowNysiis === targetNysiis;

				if (!literalMatch && !nysiisMatch) return false;
				continue; // Move to next field
			}

			// SPECIAL CASE: first_name with Nicknames
			if (fieldName === "first_name" && nicknamesEnabled) {
				const normFirstIdx = headers.indexOf("norm_first_name");
				const targetNorm = normalizeFirstName(criteriaVal);
				const rowNorm = normFirstIdx !== -1 ? String(row[normFirstIdx]) : normalizeFirstName(rowVal);

				const literalMatch = useJaro
					? jaroWinkler(rowVal.toLowerCase(), criteriaVal.toLowerCase()) >= 0.8
					: rowVal.toLowerCase() === criteriaVal.toLowerCase();
				const normMatch = rowNorm === targetNorm;

				if (!literalMatch && !normMatch) return false;
				continue; // Move to next field
			}

			// Year Logic
			if (fieldName.toLowerCase().includes("year")) {
				const targetYear = parseInt(criteriaVal);
				const rowYear = parseInt(rowVal);
				if (isNaN(targetYear) || isNaN(rowYear)) {
					if (rowVal !== criteriaVal) return false;
				} else {
					if (Math.abs(targetYear - rowYear) > yearSpan) return false;
				}
			}
			// General Matching Logic (excluding numbers)
			else {
				const isNumeric = (s) => !isNaN(s) && !isNaN(parseFloat(s));
				if (isNumeric(rowVal) && isNumeric(criteriaVal)) {
					if (rowVal !== criteriaVal) return false;
				} else {
					const lowerRow = rowVal.toLowerCase();
					const lowerCrit = criteriaVal.toLowerCase();

					// Case-insensitive partial match is ALWAYS allowed first
					const partialMatch = lowerRow.includes(lowerCrit);

					if (partialMatch) {
						// Found a literal substring, we're good
					} else if (useJaro && jaroWinkler(lowerRow, lowerCrit) >= 0.8) {
						// No literal substring, but Fuzzy is on and hits the threshold
					} else {
						return false;
					}
				}
			}
		}
		return true;
	});

	// Build name frequency tables from the full source so ranking modifiers are calibrated
	buildNameFrequencies(currentSourceData);

	// Score and rank each result
	const scored = resultsData.map(row => ({
		row,
		score: rankSearchResult(row, criteria)
	}));
	scored.sort((a, b) => b.score - a.score);

	// Prepend score column
	const rankedHeaders = ['score', ...headers];
	resultsData = scored.map(({ row, score }) => [score, ...row]);

	renderDataGrid('results', rankedHeaders, resultsData);
}

function renderDataGrid(type, hdrs, data) {
	if (type === 'source') sourceGrid.setData(hdrs, data);
	else resultsGrid.setData(hdrs, data, null, sourceGrid.columnWidths);
}

// --- INITIALIZATION ---
initGrids();

document.getElementById('source-select').addEventListener('change', (e) => {
	if (e.target.value) loadSource(e.target.value);
});

document.getElementById('search-btn').addEventListener('click', performSearch);

document.getElementById('clear-btn').addEventListener('click', () => {
	document.getElementById('search-all').value = '';
	document.getElementById('use-jaro').checked = true;
	const inputs = document.querySelectorAll('#search-grid input, #search-grid select');
	inputs.forEach(i => i.value = '');

	// Clear results data and re-render
	resultsData = [];
	renderDataGrid('results', headers, resultsData);
});

// Trigger search on Enter key
document.addEventListener('keydown', (e) => {
	if (e.key === 'Enter' && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) {
		if (e.target.closest('#search-pane') || e.target.closest('#search-all-container')) {
			performSearch();
		}
	}
});

// Trigger search when select elements OR checkboxes change
document.addEventListener('change', (e) => {
	if (e.target.tagName === 'SELECT' || (e.target.tagName === 'INPUT' && e.target.type === 'checkbox')) {
		if (e.target.closest('#search-pane') || e.target.closest('#search-all-container')) {
			performSearch();
		}
	}
});

function sortData(type, field, direction) {
	const data = type === 'source' ? currentSourceData : resultsData;
	// Results may have a prepended score column — detect it
	const activeHeaders = (type === 'results' && resultsData.length > 0 &&
		headers.indexOf('score') === -1 && resultsData[0].length === headers.length + 1)
		? ['score', ...headers]
		: headers;
	const colIdx = activeHeaders.indexOf(field);

	data.sort((a, b) => {
		const av = isNaN(a[colIdx]) ? a[colIdx] : Number(a[colIdx]);
		const bv = isNaN(b[colIdx]) ? b[colIdx] : Number(b[colIdx]);
		if (av < bv) return -1 * direction;
		if (av > bv) return 1 * direction;
		return 0;
	});

	renderDataGrid(type, activeHeaders, data);
}
