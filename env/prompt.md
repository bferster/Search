**TASK**

I am a professional genealogist who wants to trace my ancestry back to 1800. I may be Black or White, so I need to account for slavery. Much of the information may be unknown. 

I have a number of historic sources that have been transcribed into table form. I want to view the sources and search for the rows that most likely match the  search criteria as defined below. 

** SOURCES**

The sources are stored in Google Sheets and shared as publicly readable with the following is a list of their names and urls:

	Albemarle 1880 Census : https://docs.google.com/spreadsheets/d/1K9DA3aoXkU_Yicts8Umtr92N9Hug3cdeTHcUN1gDf4E/edit?usp=drive_link
	Albemarle 1870 Census : https://docs.google.com/spreadsheets/d/1BvrDE7-hJ-qUnTlZXw4fX1AcphGtdYjr9opJy2d-5Hg/edit?usp=drive_link
	Albemarle 1860 Census : https://docs.google.com/spreadsheets/d/1CUyPRnbZw16LtrugeY-EuqfzwPkJzCx-uRo2DBpJc-Y/edit?usp=drive_link
	Albemarle 1860 Slave Census : https://docs.google.com/spreadsheets/d/1c4Dn747B-rRbK8_x0H78XmddksnGECLLj_xuaP_6zg8/edit?usp=drive_link
	Albemarle 1850 Slave Census : https://docs.google.com/spreadsheets/d/1Jf2zsFW_sh-QVmwhJUD8SNamu-kflhqPONJky04_zmg/edit?usp=drive_link
	Albemarle Free Black Records : https://docs.google.com/spreadsheets/d/1zU5MIzmXrO6dDoxBu0VaE1Wc1Ihwh56BIJhSCPPxqT4/edit?usp=drive_link
	Albemarle Freedman’s Bureau : https://docs.google.com/spreadsheets/d/1BLkM18o7wF30uoV8j9gerlM9AGro1ucZAwjjBNNswa0/edit?usp=drive_link
	Albemarle Find-a-grave Records : https://docs.google.com/spreadsheets/d/1zU5MIzmXrO6dDoxBu0VaE1Wc1Ihwh56BIJhSCPPxqT4/edit?usp=drive_link

Each source contains different fields and varying numbers of rows. The first row is a header that defines the names of the fields.

**LAYOUT**

	The screen is divided vertically into 4 panes. All panes fill the screen horizontally. 

	A CONTROL pane provides access to controls and is only as tall as needed. Interior color is #999999. It is labeled “Verité  source Search” and has the @vlogo.png, 60 pixels tall positioned on the left side.
	Below the CONTROL pane is a  SOURCE DISPLAY pane that fills 50% of the screen area vertically. It is labeled with the name of the  SOURCE being shown. Interior color is #ffffff.
	Below the  SOURCE DISPLAY pane is a SEARCH pane that provides search criteria and is only as tall as needed. It is labeled “Search”. Interior color is #999999.
	Below the SEARCH pane is a RESULTS DISPLAY pane that shows the results of the search and fills the rest of the screen vertically. It is labeled “Search results”. The interior color is #ffffff.
	Show number of rows in SOURCE and RESULTS tables

**CONTROL PANE**

	Has a pulldown menu that lists all these possible files and a user can select one to load into memory. 

	Clicking on a file loads that file into memory.
	A loading icon will spin until the file is completely loaded.
	When a new file is loaded it completely replaces any source data in memory.
	Background color is #eeeeee

**SOURCE DISPLAY PANE**

	The rows are displayed in a scrollable grid, with the header row frozen at the top of the pane , and the header is rendered with black bold text:
		There can be up to 50,000 rows, so optimize the table display so that it feels fluid and fast. 
		Column widths should be adjustable.
		The rows can be sorted by clicking on the header, both ascending and descending. Sort the entire row, not just the column.
		Clicking on header should toggle direction and then sort.
		The look and feel should resemble how Google Sheets displays data.

**SEARCH PANE**

	This provides the criteria data to search by:

	Each header field in the source is shown in bold with a text box or pulldown menu to its right. This forms a field unit.
	Each text box is initially blank.
	The field units should be evenly spaced horizontally across the screen in groups of 8.
	At the bottom of the window add a green button labeled “Search” that will initiate the search process.
	Add a red button labeled “Clear” to the right of the search button which will clear all the text boxes.

	If  source has “norm_occupation” field: instead of a text box, show a pulldown menu with the following fields: “”, "Agriculture", "Food", "Textile", "Leather", "Metal", "Woodwork", "Construction", "Transportation", "Domestic", "Commerce", "Office", "Profession", "Education", "Religion", "Manufacturing", "Extraction", "Government", "Hospitality", "Craftsman", "Laborer".

	If a source has a “gender” field: instead of a text box, show a pulldown menu with the following fields:  “”, “M”, “F”.
	If a source has a “race” field: instead of a text box, show a pulldown menu with the following fields:  “”, “B”,”M”, “W”, “I”.
	If a source has a “norm_race” field: instead of a text box, show a pulldown menu with the following fields:  “”, “B”, “W”.
	If a field has “norm_first_name” in its name: instead of a text box, show a pulldown menu with the following fields:  “”, “Y”.
	If a field has “nysiis” in its name: instead of a text box, show a pulldown menu with the following fields:  “”, “Y”.

	Add a field called "Search all" with a text input box.	
		When clicked, it will search for any  occurance of tstring in thet box in asny row of the table. If found in a row, that row will be included in the results.

	If I hit the enter key on any text input box while searching, it should trigger the search button.
	Add checkbox control in search panel to use or not use the Jaro-Winkler algorithm when sesarching strings. Init to checked.

**RESULTS DISPLAY PANE**

	A results window is rendered below to the  of the SOURCE DISPLAY PANE and shows the results from any search. It should look and  work in the same way as the SOURCE DISPLAY PANE.

**SEARCHING PROCESS**

	if  there is any value in that text box or pulldown menu of any field, that is the criterion in which a row is deemed to be included in the results.

	When the “Search” button is clicked:

	The data in the RESULTS DISPLAY PANE is cleared.

	Any row that matches the criteria set in the SEARCH PANE is added to the results, if that field’s search criteria had been set by its text box or pulldown menu as defined here:

		If the row's field has the string “norm_first” in its field name, and its search criteria value is “Y”, then convert the value in the row’s field with string “first_name” in its fieldname using the NICKNAMES ALGORITHM described below and compare it to the field with the string “norm_first” in its fieldname to determine if it should be included in the results.

		If the row’s field has the string “nysiis” in its field name, and its search criteria value is “Y”,  convert the value in the row’s  field with string “last_name” in its fieldname using the NYSIIS ALGORITHM described below and compare it to the field with the string “nysiis” in its fieldname to determine if it should be included in the results.

		If the field has the string “year” in its field name, use the value in the “Year span” control to determine how close a match is needed in order to include it in the results:
		If the value is “Exact”, include in results if the field in row matches criteria exactly.
		If value is “+/- 1”, include if field is within 1 year of the criteria set.
		If the value is “+/- 2”, include if field is within 2 years of the criteria.
		If value is “+/- 5”, include if field is within 5 years.
		If value is “+/- 10”, include if field is within 10 years.

		All other fields with text values should be compared with the search criteria using the Jaro-Winkler algorithm and included in the results if the comparison is higher than .8.

		After search results are compiled, rank them using the RANKING ALGORITHM below and sort them by the score in descending order.

**NICKNAMES ALGORITHM**

	Remove all non-alphabetic characters and convert the name to uppercase.
	Convert all abbreviations to full names, e.g. "Wm" to "William", "Robt" to "Robert", "Jas" to "James", etc.
	Convert all nicknames to full names, e.g. "Bill" to "William", "Bob" to "Robert", "Jim" to "James", etc.

**NYSIIS ALGORITHM**

    1. Remove all non-alphabetic characters and convert the name to uppercase.
    2. At the beginning of name:
        a. MAC becomes MC.
        b. KN becomes N.
        d. SCH becomes S.
    3. At end of name:
        a. EE or IE becomes Y.
        b. DT, RT, RD, NT, or ND becomes D.
        c. Remove trailing S, or A.
    4. Within the name:
        a. Vowels (A, E, I, O, U) are all converted to A.
        b. Q becomes G, Z becomes S, M becomes N.
        c. PH becomes F, K becomes C.
        d. H is removed if the preceding or following character is not a vowel.
        e. W is removed if the preceding character is a vowel.
    5. Collapse all duplicate consecutive characters (e.g., AA becomes A).


** Fellegi-Sunter common names compensation setup:**

	Create a function called buildNameFrequencies(dataset):
		It takes an array of person objects (the 1870 dataset). It creates and returns two Map objects (firstNameFreq and lastNameFreq). It iterates through the dataset, normalizes the first_name and last_name (lowercase, trimmed), and counts their occurrences.

	Create a function called getNameWeightModifier(name, freqMap):
		It takes a normalized name and its corresponding frequency map. It returns an integer based on these rules: {
			Name missing/not in map: 0
			Count <= 5 (Very Rare): +15
			Count <= 20 (Uncommon): +5
			Count between 21 and 100 (Average): 0
			Count > 100 (Common): -5
			Count > 500 (Extremely Common): -15
			}


**RANKING ALGORITHM** 

	For each of the search results calculate a  weighted point score {
		score = 0
		If the search criteria included a value for a field, then that field must match the criteria in order to be included in the results.

		**Name matches** 

			if full_name is set in search criteria {
				if full_name is identical to the search criteria full_name then add +100 points.
				else if last_name is identical and first_name is identical in both datasets {
					If there is no middle_name then add +80 points.
					else then add +80 points.
				}
			}
			
			else if last_name is set in search criteria AND if last_name is identical and norm_name is identical in both datasets then add +70 points.
			else if last_name is set in search criteria AND else if last_name is identical AND first_name Jaro-Winkler > 0.8 then add +60 points.
			else if last_name is set in search criteria AND first_name is identical then add +40 points.
			else if last_name is set in search criteria AND else if last_name is Identical and the first initial of first_name is identical then add +20 points.	
			else if last_name is set in search criteria AND else if first_name Jaro-Winkler score is ≥0.85 then add +20 points. 

		**Compensate for common names**
			If the first_name is matched in the Name_match phase, call the getNameWeightModifier() function for the first_name and add it to the score.
			If the last_name is matched in the Name_match phase, call the getNameWeightModifier() function for the last_name and add it to the score.

		**Birth Year Matches:**

			if birth_year is identical in both datasets then add +50 points  
			else if birth_year +/-2 match in both datasets then add +30 points
			else if birth_year +/-5 match in both datasets then add +5 points

		**Occupation Matches:**

			if norm_occupation match in both datasets then add +10 points

		**Penalties (Red Flags):**

			gender mismatch: -200 points
			contradictory birth_place: -50 points	
			race is B or M in one dataset and W in the other dataset: -50 points
		
	