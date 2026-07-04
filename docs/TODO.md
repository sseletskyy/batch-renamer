# Backlog

- User can drag a folder from Finder to the middle section with two lists
- User can see the list of files in the folder sorted alphabetically in the left part of the middle section
- User can see the list of files with new names based on the selected pattern in the right part of the middle section
- User can click 'Apply' button at the bottom section to confirm batch renaming
- User can select the pattern in the top section. That section should show three patterns: SORT, ORIGIN, SMALL
- SORT pattern starts from 0020.<ext> and increments with step 20: 0020, 0040, 0060, etc.
- ORIGIN pattern checks the closes parent folder name as a date ('2026-01-02' or '2026_01_02') and uses that date to make a sequence '<date>_<num>', where <num> is 3 digit number starting from 1 with step = 1. Example: '2026-01-02_001.<ext>', '2026-01-02_002.<ext>'
- SMALL pattern checks the closes parent folder name as a date ('2026-01-02' or '2026_01_02') and uses that date to make a sequence '<date>_s_<num>', where <num> is 3 digit number starting from 1 with step = 1. Example: '2026-01-02_s_001.<ext>', '2026-01-02_s_002.<ext>'
- System can preselect a pattern based on the content of the folder:
  - if the folder contains files with extension 'tiff' and names start with date (e.g. '2025-03-05'), then pattern SORT is selected
  - if the folder contains files with extension 'tiff' and names are 4 digit numbers (e.g. '0020', '0105'), then pattern ORIGINAL is selected
  - if the folder contains files with extension 'jpg' ('jpeg'), then pattern SMALL is selected
- 3 patterns should occupy 100% width of the section: 30% per pattern plus margins/gaps between patterns
- List section should show a table with columns: name, extension, file size
- List section does not show nested folders and files inside of nested folders
