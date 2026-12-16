// Meo.Notiz – Texte der Oberfläche auf Deutsch und Englisch.
// HTML-Elemente tragen data-i18n (Inhalt), data-i18n-title (Tooltip) bzw. data-i18n-aria.
// Werte, die Funktionen sind, bekommen Parameter (z. B. Anzahl, Dateiname).

export const DICT = {
  de: {
    // Kopfzeile
    open: "📂 PDF öffnen", open_t: "PDF öffnen (Strg+O)",
    load: "✏️ Weiterarbeiten", load_t: "Notizen als Datei sichern oder eine gesicherte Arbeit öffnen (Strg+S sichert direkt)",
    final: "📄 Als PDF fertigstellen", final_t: "Fertige PDF mit allen Notizen speichern. Diese Datei ist fest und wird nicht mehr bearbeitet.",
    sum: "📋 Zusammenfassung", sum_t: "Alle Notizen auf einer Seite, nach Kategorien geordnet",
    sumTitle: "📋 Zusammenfassung", sumHint: "Alle Notizen nach Kategorie. Auf einen Eintrag klicken, um zur Stelle in der PDF zu springen.",
    sumEmpty: "Noch keine Notizen.", sumPage: (p) => `S. ${p}`, sumCount: (n) => `${n} ${n === 1 ? "Eintrag" : "Einträge"}`, close: "Schließen",
    contTitle: "✏️ Weiterarbeiten",
    contAuto: "✓ Deine Notizen werden automatisch in diesem Browser gespeichert. Öffnest du dieselbe PDF hier wieder, sind sie sofort da.",
    contH1: "💾 Notizen dieser PDF sichern", contS0: "Deine Notizen als Karte zur PDF sichern", contS0sub: "Jede Notiz, Markierung und Zeichnung wird mit ihrer genauen Stelle auf den Seiten gespeichert. Öffnest du später dieselbe PDF mit dieser Datei, ist alles wieder da und du arbeitest weiter.", contB0: "💾 Sichern",
    contSaveAs: (n) => `Wird gespeichert als: ${n}`,
    contH2: "📂 Gesicherte Arbeit öffnen", contHint: "Die Sicherungsdatei enthält nur deine Notizen, nicht die PDF. Deshalb gehören beide Dateien zusammen.",
    contS1: "1. Dieselbe PDF öffnen, die du beim Sichern bearbeitet hast", contS1sub: "Nicht eine andere Version oder eine Kopie mit anderem Inhalt, sonst passen die Notizen nicht.", contB1: "📂 PDF öffnen",
    contS2: "2. Die Sicherungsdatei zu dieser PDF öffnen", contS2sub: "Sie trägt denselben Namen wie die PDF, mit der Endung .meonote.json.", contFind: (n) => `Gesucht: ${n}`, contB2: "📥 Sicherungsdatei öffnen",
    finalTitle: "📄 Als PDF fertigstellen", finalGo: "📄 Weiter zum Speichern",
    finalHint: "Im nächsten Fenster als Drucker „Als PDF speichern“ bzw. „Microsoft Print to PDF“ wählen.",
    print: "🖨️ Drucken", print_t: "Drucken oder als PDF speichern (Strg+P)",
    t_select: "🖱️ Auswählen", t_select_t: "Notizen auswählen und verschieben (V)",
    t_mark: "🖍️ Markieren", t_mark_t: "Text markieren: Notiz landet im Rand der aktiven Kategorie (H)",
    t_text: "📝 Textfeld", t_text_t: "Freie Notiz an beliebiger Stelle (T)",
    t_box: "▭ Rahmen", t_box_t: "Rahmen aufziehen, z. B. um eine Tabelle (R)",
    t_arrow: "➜ Pfeil", t_arrow_t: "Pfeil zeichnen (P)",
    t_num: "🔢 Nummerierung", t_num_t: "Nummern auf die Seite setzen (N)",
    undo_t: "Rückgängig (Strg+Z)",
    del: "🗑️ Löschen", del_t: "Auswahl löschen (Entf)",
    tagline: "PDF-Notizen", lang_t: "Sprache",
    // Ränder
    marginL: "Linker Rand", marginR: "Rechter Rand",
    openL_t: "Linken Rand für Notizen öffnen oder schließen", openR_t: "Rechten Rand für Notizen öffnen oder schließen",
    addTab: "+ Kategorie", addL_t: "Neue Kategorie im linken Rand anlegen", addR_t: "Neue Kategorie im rechten Rand anlegen",
    mwL_t: "Breite des linken Rands", mwR_t: "Breite des rechten Rands",
    // Startfläche
    fileWarn: "Diese Seite wurde direkt als Datei geöffnet. So kann der Browser die PDF-Bibliothek nicht laden.<br>Bitte über „Meo Note Web starten.bat“ oder über die Web-Adresse öffnen.",
    drop: "PDF hier ablegen 🐾", drop2: "oder oben auf „📂 PDF öffnen“ klicken",
    privacy: "Die PDF bleibt auf diesem Computer. Gespeichert werden nur deine Notizen, hier im Browser.",
    // Stil
    style: "🎨 Stil", styleFor: "Stil für:", stroke: "Randfarbe / Linie", sw: "Linienstärke", fill: "Füllfarbe",
    filled: "gefüllt", alpha: "Deckkraft", tc: "Textfarbe", fsz: "Schriftgröße", pickColor: "Farbe wählen",
    ownColor: "🎨 Eigene Farbe",
    k_note: "🖍️ Markieren", k_text: "📝 Textfeld", k_box: "▭ Rahmen", k_arrow: "➜ Pfeil", k_num: "🔢 Nummerierung",
    color: "Farbe", border: "Randfarbe", font: "Schrift", f_sans: "Klar", f_serif: "Buch", f_hand: "Handschrift",
    a_start: "Anfang", a_end: "Ende", swap: "⇄ Umkehren", swap_t: "Anfang und Ende tauschen",
    e_none: "Ohne", e_tri: "Spitze", e_open: "Offene Spitze", e_dot: "Punkt", e_bar: "Strich",
    nstyle: "Darstellung", n_box: "Kästchen", n_circle: "Kreis", n_plain: "Nur Zahl",
    nSel: (n) => `(${n} ausgewählt)`,
    // Markieren & Notizen
    notes: "🖍️ Markieren & Notizen", width: "Breite", grow: "Schrift wächst mit der Notiz",
    links: "Verbindungslinien zur Textstelle", qNum: "Fragen nummerieren (?-1, ?-2 …)",
    selNone: "Notiz anklicken oder Strg+A für alle Notizen.",
    selAll: (n) => `Alle ${n} Notizen ausgewählt.`, selSome: (n) => `${n} Notiz(en) ausgewählt.`,
    // Nummern
    nums: "🔢 Nummerierung", numsHint: "Zahl wählen, dann auf die Seite klicken. Die Zählung läuft über alle Seiten weiter.",
    numSet: (k) => `Nummer ${k} setzen`, numReset: "Wieder bei 1 beginnen",
    // Druck, Zoom
    pd_title: "🖨️ Drucken",
    pd_fs: "Schriftgröße im Druck", pd_fsDown: "Notizen kleiner", pd_fsUp: "Notizen größer",
    pd_fsHint: "Gilt für die Notizen im linken und rechten Rand. Die Vorschau zeigt das Blatt.",
    pd_go: "🖨️ Drucken", pd_cancel: "Abbrechen", pd_sheet: (p, n) => `Seite ${p} / ${n}`,
    printA4: "🖨️ Druckeinstellungen", noNotes: "Noch keine Notizen.",
    printMin: (v) => `Kleinste Notizschrift auf dem Blatt: ${v} pt`,
    printSmall: ". Zu klein: Schrift vergrößern oder Ränder schmaler machen.", printOk: ". Gut lesbar.",
    zoom: "🔍 Zoom", zOut: "Verkleinern", zIn: "Vergrößern", zFit: "↔ Seitenbreite",
    page: (p, n, z) => `📄 Seite ${p} / ${n}   🔍 ${z} %`,
    // Tipps
    tips: `<h4>🐾 So geht's</h4>
      <ol>
        <li><b>PDF öffnen</b> oder ins Fenster ziehen.</li>
        <li><b>Rand öffnen:</b> Häkchen bei <b>Linker Rand</b> oder <b>Rechter Rand</b> setzen. Dann erscheinen die Kategorien dieser Seite.</li>
        <li><b>Kategorien einrichten:</b> Doppelklick auf „Gruppe A“ usw. und einen eigenen Namen geben, z. B. <i>Vokabeln</i> oder <i>Kernaussagen</i>. Mit <b>+ Kategorie</b> weitere anlegen.</li>
        <li><b>Farbe wählen:</b> Kategorie anklicken, dann rechts unter <b>🎨 Stil</b> auf das Farbfeld klicken. Der Regler <b>Deckkraft</b> macht die Markierung heller oder kräftiger.</li>
        <li><b>Text markieren:</b> Die Notiz erscheint im <b>Rand der Kategorie</b> und enthält den markierten Text.</li>
        <li><b>Notiz bearbeiten:</b> Doppelklick. <b>**Text**</b> wird fett.</li>
      </ol>
      <h4>💾 Speichern und weiterarbeiten</h4>
      <ol>
        <li>Deine Notizen werden <b>automatisch</b> in diesem Browser gespeichert.</li>
        <li><b>Weiterarbeiten → Sichern</b> legt eine Sicherungsdatei (<i>.meonote.json</i>) an, z. B. für einen anderen Computer. Die PDF selbst ist nicht enthalten.</li>
        <li><b>Weiterarbeiten → Gesicherte Arbeit öffnen:</b> zuerst <b>dieselbe PDF</b>, dann die <b>Sicherungsdatei mit gleichem Namen</b> (z. B. <i>Artikel.pdf</i> → <i>Artikel.meonote.json</i>).</li>
        <li><b>Als PDF fertigstellen</b> speichert eine fertige PDF mit allen Notizen, die nicht mehr bearbeitet wird.</li>
      </ol>
      <h4>❓ Fragen</h4>
      <p>Die Kategorie <b>Fragen</b> ist fest. Ist sein Rand geschlossen, steht nur ein <b>?</b> neben der Stelle. Nummern (?-1, ?-2 …) rechts unter <b>Markieren & Notizen</b> einschalten.</p>
      <h4>✏️ Zeichnen</h4>
      <p><b>Textfeld</b>, <b>Rahmen</b>, <b>Pfeil</b> oder <b>Nummerierung</b> oben wählen. Rechts unter <b>🎨 Stil</b> erscheinen nur die Einstellungen für dieses Werkzeug.</p>
      <p><b>Pfeil:</b> Anfang und Ende einzeln wählen (Spitze, Punkt, Strich …). Einen ausgewählten Pfeil an den <b>runden Griffen</b> ziehen, um Anfang oder Ende zu versetzen. Mit <b>Shift</b> rastet der Winkel in 15°-Schritten ein.</p>
      <h4>⌨️ Kurzbefehle</h4>
      <ul>
        <li><b>Zwei Notizen aufeinanderziehen:</b> zusammenführen</li>
        <li><b>Blauer Eckgriff:</b> Größe ändern</li>
        <li><b>Rechtsklick auf eine Kategorie:</b> umbenennen, Seite wechseln, löschen</li>
        <li><b>Strg+A</b> alle Notizen · <b>Entf</b> löschen · <b>Strg+Z</b> rückgängig</li>
        <li><b>V</b> Auswählen · <b>H</b> Markieren · <b>T</b> Textfeld · <b>R</b> Rahmen · <b>P</b> Pfeil · <b>N</b> Nummerierung</li>
        <li><b>Strg + Mausrad:</b> zoomen</li>
      </ul>`,
    legal: `<a href="datenschutz.html" target="_blank">Datenschutz</a> · <a href="datenschutz.html#impressum" target="_blank">Impressum</a>`,
    // Tabs
    gA: "Gruppe A", gB: "Gruppe B", gC: "Gruppe C", gD: "Gruppe D", fragen: "Fragen",
    tab_t: "Klicken: aktiv · Doppelklick: umbenennen · Rechtsklick: Optionen",
    tabName: "Name der Kategorie", newTab: "Name der neuen Kategorie",
    m_rename: "✏️ Umbenennen", m_color: "🎨 Farbe ändern", m_toR: "➡️ In den rechten Rand", m_toL: "⬅️ In den linken Rand",
    m_delTab: "🗑️ Kategorie löschen", m_delete: "🗑️ Löschen", m_edit: "✏️ Text bearbeiten", m_moveTo: (n) => `↪ Zu „${n}“`,
    fixedTab: "Die Kategorie „Fragen“ ist fest und kann nicht gelöscht werden.",
    minOneTab: "Mindestens eine Kategorie bleibt erhalten.",
    confirmDelTab: (n) => `Kategorie „${n}“ löschen? Vorhandene Notizen bleiben erhalten.`,
    // Meldungen
    start: "Eine PDF öffnen, um mit den Notizen zu beginnen.",
    saveFail: (e) => "Speichern im Browser fehlgeschlagen: " + e,
    noUndo: "Keine Aktion zum Rückgängigmachen.",
    notPdf: "Bitte eine PDF-Datei wählen.", loading: "PDF wird geladen …",
    openFail: (e) => "Die Datei konnte nicht geöffnet werden: " + e,
    opened: (f, n) => `Geöffnet: ${f} (${n} ${n === 1 ? "Seite" : "Seiten"})`, restored: (n) => ` · ${n} gespeicherte Notizen geladen`,
    renderFail: (p) => `Seite ${p} konnte nicht gezeichnet werden.`,
    addedToLast: "Zur letzten Notiz hinzugefügt.",
    qMarked: (s) => `Frage markiert. Für eine Notiz dazu den ${s === "L" ? "linken" : "rechten"} Rand öffnen.`,
    marginOpened: (s) => `${s === "L" ? "Linker" : "Rechter"} Rand wurde geöffnet.`,
    confirmMerge: "Diese zwei Notizen zu einer zusammenführen?", merged: "Notizen zusammengeführt.",
    nothingSel: "Nichts ausgewählt.", pdfFirst: "Zuerst eine PDF öffnen.",
    printPrep: "Seiten werden für den Druck vorbereitet …",
    printOpen: "Druckdialog geöffnet. Tipp: „Als PDF speichern“ erzeugt eine PDF mit Notizen.",
    exported: "Sicherungsdatei gespeichert. Später über „Weiterarbeiten“ wieder öffnen.",
    importFirst: "Zuerst dieselbe PDF öffnen, dann die Sicherungsdatei.",
    badFile: "Die Datei ist keine gültige Notizdatei.",
    otherDoc: (n) => `Diese Notizen gehören zu „${n}“, nicht zur geöffneten PDF. Trotzdem laden? Positionen können abweichen.`,
    imported: (n) => `${n} Notizen geladen.`,
    note: "Notiz",
  },

  en: {
    open: "📂 Open PDF", open_t: "Open PDF (Ctrl+O)",
    load: "✏️ Continue work", load_t: "Back up your notes as a file or open saved work (Ctrl+S backs up directly)",
    final: "📄 Finish as PDF", final_t: "Save a finished PDF with all notes. This file is fixed and no longer editable.",
    sum: "📋 Summary", sum_t: "All notes on one page, sorted by category",
    sumTitle: "📋 Summary", sumHint: "All notes by category. Click an entry to jump to that place in the PDF.",
    sumEmpty: "No notes yet.", sumPage: (p) => `p. ${p}`, sumCount: (n) => `${n} ${n === 1 ? "entry" : "entries"}`, close: "Close",
    contTitle: "✏️ Continue work",
    contAuto: "✓ Your notes are saved automatically in this browser. If you open the same PDF here again, they are back right away.",
    contH1: "💾 Save the notes of this PDF", contS0: "Save your notes as a map of the PDF", contS0sub: "Every note, highlight and drawing is saved with its exact place on the pages. Open the same PDF with this file later and everything is back, so you can carry on.", contB0: "💾 Back up",
    contSaveAs: (n) => `Will be saved as: ${n}`,
    contH2: "📂 Open saved work", contHint: "The backup file contains only your notes, not the PDF. That is why both files belong together.",
    contS1: "1. Open the same PDF you were working on when you backed up", contS1sub: "Not another version or a copy with different content, otherwise the notes will not fit.", contB1: "📂 Open PDF",
    contS2: "2. Open the backup file for this PDF", contS2sub: "It has the same name as the PDF, ending in .meonote.json.", contFind: (n) => `Look for: ${n}`, contB2: "📥 Open backup file",
    finalTitle: "📄 Finish as PDF", finalGo: "📄 Continue to save",
    finalHint: "In the next window choose “Save as PDF” or “Microsoft Print to PDF” as the printer.",
    print: "🖨️ Print", print_t: "Print or save as PDF (Ctrl+P)",
    t_select: "🖱️ Select", t_select_t: "Select and move notes (V)",
    t_mark: "🖍️ Highlight", t_mark_t: "Highlight text: the note goes into the margin of the active category (H)",
    t_text: "📝 Text box", t_text_t: "Free note anywhere on the page (T)",
    t_box: "▭ Frame", t_box_t: "Draw a frame, e.g. around a table (R)",
    t_arrow: "➜ Arrow", t_arrow_t: "Draw an arrow (P)",
    t_num: "🔢 Numbering", t_num_t: "Place numbers on the page (N)",
    undo_t: "Undo (Ctrl+Z)",
    del: "🗑️ Delete", del_t: "Delete selection (Del)",
    tagline: "PDF notes", lang_t: "Language",
    marginL: "Left margin", marginR: "Right margin",
    openL_t: "Open or close the left margin for notes", openR_t: "Open or close the right margin for notes",
    addTab: "+ Category", addL_t: "Add a category to the left margin", addR_t: "Add a category to the right margin",
    mwL_t: "Width of the left margin", mwR_t: "Width of the right margin",
    fileWarn: "This page was opened directly as a file, so the browser cannot load the PDF library.<br>Please open it via “Meo Note Web starten.bat” or the web address.",
    drop: "Drop a PDF here 🐾", drop2: "or click “📂 Open PDF” above",
    privacy: "The PDF stays on this computer. Only your notes are saved, here in the browser.",
    style: "🎨 Style", styleFor: "Style for:", stroke: "Border / line colour", sw: "Line width", fill: "Fill colour",
    filled: "filled", alpha: "Opacity", tc: "Text colour", fsz: "Font size", pickColor: "Choose colour",
    ownColor: "🎨 Custom colour",
    k_note: "🖍️ Highlight", k_text: "📝 Text box", k_box: "▭ Frame", k_arrow: "➜ Arrow", k_num: "🔢 Numbering",
    color: "Colour", border: "Border colour", font: "Font", f_sans: "Clean", f_serif: "Book", f_hand: "Handwriting",
    a_start: "Start", a_end: "End", swap: "⇄ Reverse", swap_t: "Swap start and end",
    e_none: "None", e_tri: "Arrowhead", e_open: "Open arrowhead", e_dot: "Dot", e_bar: "Bar",
    nstyle: "Style", n_box: "Box", n_circle: "Circle", n_plain: "Number only",
    nSel: (n) => `(${n} selected)`,
    notes: "🖍️ Highlights & notes", width: "Width", grow: "Text grows with the note",
    links: "Connecting lines to the text", qNum: "Number questions (?-1, ?-2 …)",
    selNone: "Click a note, or Ctrl+A for all notes.",
    selAll: (n) => `All ${n} notes selected.`, selSome: (n) => `${n} note(s) selected.`,
    nums: "🔢 Numbering", numsHint: "Pick a number, then click on the page. Counting continues across all pages.",
    numSet: (k) => `Place number ${k}`, numReset: "Start again at 1",
    pd_title: "🖨️ Print",
    pd_fs: "Print text size", pd_fsDown: "Smaller notes", pd_fsUp: "Larger notes",
    pd_fsHint: "Applies to the notes in the left and right margins. The preview shows the sheet.",
    pd_go: "🖨️ Print", pd_cancel: "Cancel", pd_sheet: (p, n) => `Page ${p} / ${n}`,
    printA4: "🖨️ Print settings", noNotes: "No notes yet.",
    printMin: (v) => `Smallest note text on paper: ${v} pt`,
    printSmall: ". Too small: enlarge the text or make the margins narrower.", printOk: ". Easy to read.",
    zoom: "🔍 Zoom", zOut: "Zoom out", zIn: "Zoom in", zFit: "↔ Fit width",
    page: (p, n, z) => `📄 Page ${p} / ${n}   🔍 ${z} %`,
    tips: `<h4>🐾 How it works</h4>
      <ol>
        <li><b>Open a PDF</b> or drag it into the window.</li>
        <li><b>Open a margin:</b> tick <b>Left margin</b> or <b>Right margin</b>. The categories of that side appear.</li>
        <li><b>Set up categories:</b> double-click “Group A” etc. and give it your own name, e.g. <i>Vocabulary</i> or <i>Key points</i>. Add more with <b>+ Category</b>.</li>
        <li><b>Choose a colour:</b> click a category, then click the colour field under <b>🎨 Style</b> on the right. The <b>Opacity</b> slider makes the highlight lighter or stronger.</li>
        <li><b>Highlight text:</b> the note appears in the <b>category's margin</b> and contains the highlighted text.</li>
        <li><b>Edit a note:</b> double-click. <b>**text**</b> becomes bold.</li>
      </ol>
      <h4>💾 Save and continue work</h4>
      <ol>
        <li>Your notes are saved <b>automatically</b> in this browser.</li>
        <li><b>Continue work → Back up</b> creates a backup file (<i>.meonote.json</i>), e.g. for another computer. The PDF itself is not included.</li>
        <li><b>Continue work → Open saved work:</b> first <b>the same PDF</b>, then the <b>backup file with the same name</b> (e.g. <i>Article.pdf</i> → <i>Article.meonote.json</i>).</li>
        <li><b>Finish as PDF</b> saves a finished PDF with all notes that is no longer edited.</li>
      </ol>
      <h4>❓ Questions</h4>
      <p>The <b>Questions</b> category is fixed. If its margin is closed, only a <b>?</b> appears next to the passage. Turn on numbers (?-1, ?-2 …) under <b>Highlights & notes</b> on the right.</p>
      <h4>✏️ Drawing</h4>
      <p>Choose <b>Text box</b>, <b>Frame</b>, <b>Arrow</b> or <b>Numbering</b> at the top. Under <b>🎨 Style</b> on the right you only see the settings for that tool.</p>
      <p><b>Arrow:</b> choose the start and the end separately (arrowhead, dot, bar …). Drag the <b>round handles</b> of a selected arrow to move its start or end. Hold <b>Shift</b> to snap the angle in 15° steps.</p>
      <h4>⌨️ Shortcuts</h4>
      <ul>
        <li><b>Drag one note onto another:</b> merge them</li>
        <li><b>Blue corner handle:</b> resize</li>
        <li><b>Right-click a category:</b> rename, switch side, delete</li>
        <li><b>Ctrl+A</b> all notes · <b>Del</b> delete · <b>Ctrl+Z</b> undo</li>
        <li><b>V</b> Select · <b>H</b> Highlight · <b>T</b> Text box · <b>R</b> Frame · <b>P</b> Arrow · <b>N</b> Numbering</li>
        <li><b>Ctrl + mouse wheel:</b> zoom</li>
      </ul>`,
    legal: `<a href="datenschutz.html#english" target="_blank">Privacy</a> · <a href="datenschutz.html#impressum" target="_blank">Legal notice</a>`,
    gA: "Group A", gB: "Group B", gC: "Group C", gD: "Group D", fragen: "Questions",
    tab_t: "Click: activate · Double-click: rename · Right-click: options",
    tabName: "Category name", newTab: "Name of the new category",
    m_rename: "✏️ Rename", m_color: "🎨 Change colour", m_toR: "➡️ Move to right margin", m_toL: "⬅️ Move to left margin",
    m_delTab: "🗑️ Delete category", m_delete: "🗑️ Delete", m_edit: "✏️ Edit text", m_moveTo: (n) => `↪ To “${n}”`,
    fixedTab: "The “Questions” category is fixed and cannot be deleted.",
    minOneTab: "At least one category must remain.",
    confirmDelTab: (n) => `Delete category “${n}”? Existing notes are kept.`,
    start: "Open a PDF to start taking notes.",
    saveFail: (e) => "Saving in the browser failed: " + e,
    noUndo: "Nothing to undo.",
    notPdf: "Please choose a PDF file.", loading: "Loading PDF …",
    openFail: (e) => "The file could not be opened: " + e,
    opened: (f, n) => `Opened: ${f} (${n} ${n === 1 ? "page" : "pages"})`, restored: (n) => ` · ${n} saved notes loaded`,
    renderFail: (p) => `Page ${p} could not be drawn.`,
    addedToLast: "Added to the last note.",
    qMarked: (s) => `Question marked. Open the ${s === "L" ? "left" : "right"} margin to add a note to it.`,
    marginOpened: (s) => `${s === "L" ? "Left" : "Right"} margin opened.`,
    confirmMerge: "Merge these two notes into one?", merged: "Notes merged.",
    nothingSel: "Nothing selected.", pdfFirst: "Open a PDF first.",
    printPrep: "Preparing pages for printing …",
    printOpen: "Print dialog opened. Tip: “Save as PDF” creates a PDF with your notes.",
    exported: "Backup file saved. Open it later via “Continue work”.",
    importFirst: "Open the same PDF first, then the backup file.",
    badFile: "This file is not a valid notes file.",
    otherDoc: (n) => `These notes belong to “${n}”, not to the open PDF. Load anyway? Positions may differ.`,
    imported: (n) => `${n} notes loaded.`,
    note: "Note",
  },
};
