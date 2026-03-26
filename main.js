/**
 * Verité Source Search - Main Logic
 */

// Initialize Virtual Grids
let sourceGrid, resultsGrid;

// --- CONFIG & STATE ---
const SOURCES = {
	"A1880C": { name: "Albemarle 1880 Census", url: "https://docs.google.com/spreadsheets/d/1K9DA3aoXkU_Yicts8Umtr92N9Hug3cdeTHcUN1gDf4E/export?format=csv" },
	"A1870C": { name: "Albemarle 1870 Census", url: "https://docs.google.com/spreadsheets/d/1BvrDE7-hJ-qUnTlZXw4fX1AcphGtdYjr9opJy2d-5Hg/export?format=csv" },
	"A1860C": { name: "Albemarle 1860 Census", url: "https://docs.google.com/spreadsheets/d/1CUyPRnbZw16LtrugeY-EuqfzwPkJzCx-uRo2DBpJc-Y/export?format=csv" },
	"A1860SC": { name: "Albemarle 1860 Slave Census", url: "https://docs.google.com/spreadsheets/d/1c4Dn747B-rRbK8_x0H78XmddksnGECLLj_xuaP_6zg8/export?format=csv" },
	"A1850SC": { name: "Albemarle 1850 Slave Census", url: "https://docs.google.com/spreadsheets/d/1Jf2zsFW_sh-QVmwhJUD8SNamu-kflhqPONJky04_zmg/export?format=csv" },
	"AFBR": { name: "Albemarle Free Black Records", url: "https://docs.google.com/spreadsheets/d/1zU5MIzmXrO6dDoxBu0VaE1Wc1Ihwh56BIJhSCPPxqT4/export?format=csv" },
	"AFB": { name: "Albemarle Freedman’s Bureau", url: "https://docs.google.com/spreadsheets/d/1BLkM18o7wF30uoV8j9gerlM9AGro1ucZAwjjBNNswa0/export?format=csv" },
	"AFG": { name: "Albemarle Find-a-grave Records", url: "https://docs.google.com/spreadsheets/d/1zU5MIzmXrO6dDoxBu0VaE1Wc1Ihwh56BIJhSCPPxqT4/export?format=csv" },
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

// Nicknames Logic (Simplified)
const NICKNAMES_MAP = {
	"WM": "WILLIAM",
	"ROBT": "ROBERT",
	"JAS": "JAMES",
	"BILL": "WILLIAM",
	"BOB": "ROBERT",
	"JIM": "JAMES",
	"DAN": "DANIEL",
	"THOS": "THOMAS",
	"SAM": "SAMUEL",
	// Add more as needed
};

function normalizeFirstName(name) {
	if (!name) return "";
	let s = name.replace(/[^A-Z]/gi, '').toUpperCase();
	return NICKNAMES_MAP[s] || s;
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
	if (sourceName.includes("Census") || sourceName.includes("Records")) {
		baseHeaders.push("norm_first_name", "nysiis", "norm_occupation");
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

	renderDataGrid('results', headers, resultsData);
}

function renderDataGrid(type, headers, data) {
	if (type === 'source') sourceGrid.setData(headers, data);
	else resultsGrid.setData(headers, data, null, sourceGrid.columnWidths);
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
	const colIdx = headers.indexOf(field);

	data.sort((a, b) => {
		if (a[colIdx] < b[colIdx]) return -1 * direction;
		if (a[colIdx] > b[colIdx]) return 1 * direction;
		return 0;
	});

	renderDataGrid(type, headers, data);
}
