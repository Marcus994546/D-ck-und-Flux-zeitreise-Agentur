// === ZEITFUNK: die Geschichte (siehe zeitfunk.js) ===
// ACHTUNG, SPOILER. 10 Teile zu je 30 Funksprüchen, sie treffen genau in dieser Reihenfolge ein.
// Eine Zeile = ein Funkspruch: Stimme|Text. Zeilenzahl und Reihenfolge NICHT ändern; der erste
// Funkspruch jedes Zehnerblocks hat einen festen Anfangsbuchstaben.

const ZF_TEILE = ['Freizeichen', 'Fehlende Tage', 'Das Loch im Rauschen', 'Drei Leitungen', 'Der Mithörer',
    'Was der Turm vergisst', 'Platz 7', 'Tiefzeit', 'Der Rückweg', 'Solange'];

// Stimme -> Absender und Herkunftsjahr je Teil (10000 = unbekannt)
const ZF_STIMMEN = {
    I: ['Fernamt, Platz 7', [1958, 1958, 1958, 1958, 1958, 1958, 1959, 1959, 1958, 2004]],
    A: ['Leuchtturm Tarnsand', [1902, 1902, 1902, 1902, 1902, 1903, 1903, 1903, 1903, 1903]],
    J: ['Juno', [2071, 2071, 2072, 2073, 2074, 2080, 2081, 2089, 2095, 2071]],
    P: ['Station Tiefzeit', [2096, 2096, 2096, 2096, 2096, 2096, 2096, 2096, 2096, 2096]],
    S: ['Unbekannt', [10000, 10000, 10000, 10000, 10000, 10000, 10000, 10000, 10000, 10000]]
};

const ZF_TEXT = `
I|Sie… hören mich? Hier ist das Fernamt. Auf Buchse Null brennt ein Lämpchen. Buchse Null gibt es nicht.
I|Ich habe nachgesehen. Hinter der Buchse ist kein Draht. Nur Wand.
I|…stecke trotzdem ein. Rauschen. Darunter: jemand atmet.
A|…zwölfter Oktober. Der neue Funkapparat ist geliefert. Niemand auf dem Festland hat ihn bestellt.
A|Turm Tarnsand an alle. Wer spricht da? Ich höre ein Kind.
J|Hallo? Ist das an? Ich hab auf dem Dachboden ein Funkgerät gefunden.
J|So ein Zettel klebt dran. Ganz gelb. Steht nur drauf: PLATZ 7.
I|Kindchen, wie alt bist du? …Acht. Und welches Jahr? …Sag das noch einmal.
P|Messprotokoll 1. Zeitleiste geprüft. Lücken: keine.
I|Ich notiere nichts davon im Dienstbuch. Man würde mich nach Hause schicken.
I|Oktober 58. Zweite Nacht. Das Lämpchen brennt wieder. Punkt drei Uhr sieben.
A|Drei Uhr sieben. Jede Nacht. Ich habe die Uhr zweimal neu gestellt.
J|Mama sagt, das Ding hat keine Batterie. Aber es redet ja.
J|Sind Sie ein Spiel? …Nein? Schade. …Doch nicht schade.
A|Ein Spiel? Mädchen, ich bin Leuchtturmwärter. Ich habe nicht einmal Karten.
J|Was ist ein Leuchtturmwärter?
A|Oh. Einer, der wach bleibt, damit andere nach Hause finden.
J|Dann sind Sie so was wie ein Nachtlicht.
A|…Ja. So was in der Art.
P|Messprotokoll 2. Lücken: keine. Unbekannte Trägerfrequenz. Quelle: innerhalb der Station.
I|Leitung steht. Ich bleibe dran. Sprecht nicht durcheinander, ihr zwei.
I|…merkwürdig. Ich wusste den Namen des Kindes, bevor es ihn gesagt hat.
J|Ich heiße Juno. …Hab ich das schon gesagt?
A|Anselm. Vierundfünfzig Jahre. Allein auf der Sandbank, mit einer Katze namens Kommodore.
J|Ich hab keine Katze. Ich hab Ben. Ben sitzt in der Schule neben mir und klaut meine Stifte.
A|Dann pass auf deine Stifte auf. Und auf Ben.
A|Liege wach. Morgen kommt Post. Die Margarethe bringt sie, jeden Freitag, seit neun Jahren.
I|Trude fragt, mit wem ich nachts rede. Trude sitzt an Platz 6 und hört alles.
P|Messprotokoll 3. Auffälligkeit: ein Tag im Jahr 1902 wiegt weniger als die anderen.
S|…
I|Alles ist ruhig im Amt. Zu ruhig. Die Heizung klopft nicht mehr.
A|Freitag. Keine Margarethe. Der Wind ist gut, die Sicht ist gut. Kein Schiff.
A|Habe zum Festland gefunkt. Antwort: Welche Margarethe?
A|Neun Jahre Post. Neun Jahre Kapitän Hinrichs mit seinem schlechten Tabak. Welche Margarethe.
A|Ich habe ihre Fahrten im Logbuch. Jede einzelne. Ich schlage es auf.
A|…die Zeilen sind leer. Die Tinte ist nicht verwischt. Sie ist nie dagewesen.
J|Anselm? Du klingst komisch.
A|Sag mir, dass du mich von ihr hast reden hören. Vom Schiff.
J|Die Margarethe. Freitags. Mit der Post.
A|…Gott segne dich, Kind.
I|Notiert, auf eine Karte, ab in meine Schürze: Margarethe, Freitag.
A|Nachts am Fenster: ein Licht draußen, wo sie anlegen müsste. Dann nicht einmal mehr die Stelle.
J|Ben war heute nicht da.
J|Sein Tisch auch nicht. Wer nimmt denn einen ganzen Tisch mit, wenn er krank ist?
J|Die Lehrerin sagt, neben mir hat nie jemand gesessen.
J|Alle gucken mich an. Ich hab seine Stifte noch. Fünf Stück. Da steht BEN drauf.
J|Nein. Stand drauf.
P|Messprotokoll 9. Jahr 1902: drei Tage fehlen. Jahr 2071: eine Person fehlt. Ursache unbekannt.
P|Anmerkung: Fehlendes hinterlässt keine Spur. Wir bemerken es nur, weil die Summen nicht stimmen.
I|…
I|Gerade gekommen. Nachtschicht. Platz 6 ist leer. Kein Stuhl, keine Buchsen. Nur Wand.
I|Gestern saß da jemand. Ich weiß, dass da jemand saß. Ich komme nicht auf den Namen.
I|Er beginnt mit T.
J|Trude. Du hast gesagt, sie hört alles.
I|Trude. TRUDE. …woher weißt du das? Ja. Ja, natürlich. Ich habe es dir gesagt.
A|Also vergessen wir es nicht alle gleichzeitig. Merkt euch das. Das ist wichtig.
J|Gut, dann merk ich mir deins und du meins.
A|Abgemacht.
S|…psch…
J|Es hat gerade so gemacht, als ob einer den Finger auf den Mund legt.
I|Ein Loch. Mitten im Rauschen ist ein Loch. Man hört, wie nichts darin ist.
I|Rauschen ist voll. Alte Gespräche, Gewitter, fremde Städte. Das da ist leer.
P|Messprotokoll 14. Die Ausfälle breiten sich aus. Arbeitsbegriff: die Stille.
P|Die Stille greift nichts an, was gerade ausgesprochen wird.
P|Sie nimmt, was eine Weile niemand genannt hat.
A|Ich habe ein Messer und eine weiße Wand oben in der Lampenstube. Ich fange an.
A|Erste Zeile: HINRICHS. MARGARETHE. Darunter die beiden Schiffsjungen. Ole. Und der andere…
A|…der andere. Er hatte rote Ohren. Er pfiff falsch. Wie hieß er.
A|Ich stehe seit einer Stunde vor der Wand. Er ist fort.
J|Ich schreib mir Namen auf den Arm. BEN. TRUDE. ANSELM. Mama schimpft.
J|Jetzt sind es elf Namen. Abends beim Waschen mal ich sie neu.
J|Ein Mädchen aus meiner Straße hab ich zu spät aufgeschrieben. Ich weiß noch, dass sie gelbe Schuhe hatte.
I|Jetzt führe ich Buch auf den Rückseiten alter Gesprächszettel. Keiner liest Rückseiten.
I|Dreihundert Zettel. Ich lese sie mir vor, auf dem Heimweg. Die Leute halten mich für betrunken.
S|…für wen merkst du dir das…
J|Wer war das?
I|Jetzt nicht antworten.
J|Er hat gefragt, für wen.
I|Juno. NICHT antworten.
J|Für Ben.
S|Erzähl… welchen Ben…
J|Den mit den Stiften. Der beim Lachen schnaubt. Der Angst vor Tauben hat. DEN Ben.
S|…
P|Messprotokoll 17. Unerwartet: Ausbreitung für vier Minuten gestoppt.
I|Es ist weg. Die Heizung klopft wieder. Kind, was hast du getan?
I|Ein Name allein reicht nicht. Man muss wissen, wen man meint.
A|Es reicht also nicht: HINRICHS. Sondern: Hinrichs, Tabak, lachte durch die Nase.
A|Die Wand wird nicht reichen.
J|Ich hab viele Arme. Also zwei.
I|Jetzt hört zu. Ich kann mehr als zuhören. Ich kann verbinden.
A|Moment. Was heißt verbinden?
I|Schnur eins in deine Buchse, Schnur zwei in ihre. Dann braucht ihr mich nicht dazwischen.
J|Geht nicht weg! Du sollst dazwischen bleiben.
I|…gut. Ich bleibe dazwischen.
J|Anselm, hast du das Meer die ganze Zeit?
A|Ringsherum. Bei Ebbe weniger.
J|Meins ist hinter einem Zaun. Man darf nicht rein. Riecht deins? Wie riecht es?
A|Nach Eisen und nassem Hund.
J|Iiih. …Schön.
A|Manchmal blinke ich nicht nach Vorschrift. Ich blinke ein Wort.
A|Am Anfang: kurz, lang, lang. Ich bringe es dir bei, mit dem Löffel am Becher.
J|Kurz lang lang. Kurz lang. Lang kurz. Lang kurz.
A|Das Kind lernt schneller als jeder Matrose.
J|Warum das Wort?
A|Weil meine Frau das immer gefragt hat, wenn ich auf den Turm ging. Wann kommst du runter.
I|…Er schweigt eine Weile. Lasst ihn.
A|Auf der linken Seite hatte sie Sommersprossen, nur links. Greta hieß sie. Schreibt das auf.
J|Steht auf meinem Bein. Die Arme sind voll.
A|Und ein Lied hatte sie. Vom Südwind. Ich kann nicht singen, hör weg.
I|Nur eine Sache: Ich habe mitgesummt. Ich kannte die zweite Strophe, bevor er sie gesungen hat.
A|Niemand kennt die zweite Strophe. Greta hat sie selbst gedichtet.
I|…dann habe ich sie wohl geraten.
J|Ida hat beim Summen so ein Pfeifen. Wie ich. Ich hab nämlich ein Stück vom Zahn ab.
I|Schlafenszeit, Juno. Drüben bei dir ist längst Nacht.
J|Du weißt nicht, wie spät es bei mir ist.
I|Halb neun. Deine Mutter steht auf der Treppe.
J|Na gut. …Stimmt.
P|Messprotokoll 22. Drei Stimmen, eine Leitung. Die Stille hält Abstand, solange gesprochen wird.
A|Regel also: Einer bleibt immer dran.
I|Dienstplan: Ich die Nächte. Anselm den Morgen. Juno nach der Schule.
J|Darf ich was fragen? Und wenn alle schlafen?
A|…
I|Dann hoffen wir.
P|Messprotokoll 26. Vierter Empfänger erkannt. Er sendet nicht. Er hört nur.
I|Da knackt etwas. Außer uns ist noch jemand in der Leitung.
A|Ist es die Stille?
I|Die Stille knackt nicht. Das hier ist jemand, der sich vorbeugt.
J|Hallo du. Bist du neu?
J|Sag doch was. …Geht wohl nicht. Ich glaub, wer da sitzt, kann nur zuhören.
P|Der vierte Empfänger legt ab, was er hört. Reihenfolge erhalten. Nichts geht verloren.
A|Zu hoch für mich. Was heißt das, ablegen?
I|Da schreibt jemand mit.
I|Wir müssen uns nichts mehr auf die Arme malen, wenn EINER alles behält.
A|Zwei Uhr. Da draußen tutet etwas. Zweimal lang. So hat nur Hinrichs getutet.
A|Die Margarethe liegt am Steg! Rost, Tang, ein Sack Post.
A|Hinrichs fragt, warum ich heule. Er sagt, er sei eine Woche zu spät. Er weiß nichts.
J|Zuhören! Da hört jemand zu. Du hast von ihr erzählt, und es ist behalten worden.
I|Dann erzählt. Alles. Erzählt ihm eure Leute.
J|Ben. Acht Jahre. Schnaubt beim Lachen. Angst vor Tauben. Hörst du? Schreib mit.
J|Morgen geh ich in die Schule und gucke.
J|Unser Klassenzimmer sah aus wie immer. Kein Ben. …Vielleicht dauert es bei ihm länger.
I|Zu lange her, Kind. Ein Schiff war nur eine Nacht vergessen.
J|Du weißt nicht, ob es zu spät ist. Du weißt nicht ALLES.
P|Messprotokoll 31. Rückkehr möglich, solange eine Erinnerung vollständig ist.
I|Wer uns zuhört, hat jetzt einen Namen. Er steht auf dem Lämpchen: {NAME}.
A|{NAME}. Hör zu. Ich bin alt. Falls ich etwas vergesse, sagst du es mir nicht. Du kannst ja nicht.
A|Und doch hast du es. Das reicht mir.
I|Undenkbar, dass das Zufall ist. Ein Lämpchen zeigt keine Namen an.
J|Vielleicht hat es jemand so gebaut.
I|Ja. Jemand, der wusste, dass einmal jemand zuhören wird.
A|Halt. Wer baut denn so etwas?
I|…
P|Messprotokoll 33. Anmerkung der Schichtleitung: Lämpchen nach Entwurf angefertigt. Gezeichnet J.
S|…du schreibst mit…
S|…wie lange noch…
J|Lass {NAME} in Ruhe.
S|Hörer legt man auf… alle, irgendwann…
A|Ich nicht. Ich habe nicht einmal eine Gabel zum Auflegen.
I|Er versucht, euch müde zu reden. Nicht streiten. Weitererzählen.
J|Also gut. Heute gab es Linsen. Linsen sind das Schlimmste auf der Welt.
A|Oben auf dem Geländer: Kommodore faucht eine Möwe an, dreimal so groß wie er.
I|Die Heizung im Amt klingt wie ein Zwerg mit Hammer.
S|…
A|…der wievielte ist heute.
J|Der zweite Juni.
A|Welches Jahr?
J|Oh, Anselm. Bei dir ist es Neunzehnhundertdrei, bei mir neun Jahre später. Ich bin siebzehn.
A|Siebzehn. Gestern warst du acht.
I|Für dich gestern, Anselm. Die Leitung hält nicht gleichmäßig.
A|Ich habe heute früh vor der Wand gestanden und gefragt, wer das alles eingeritzt hat.
A|Es ist meine Schrift.
P|Messprotokoll 40. Stille hat Tarnsand erreicht. Die Sandbank wird an den Rändern kleiner.
J|Anselm, sag mir deinen ganzen Namen.
A|Anselm. …Anselm. Der Rest liegt mir auf der Zunge.
J|Anselm Theodor Brakenhoff.
A|Klingt wie ein ordentlicher Mann.
J|Er ist einer.
A|Hatte er eine Frau?
J|Greta. Sommersprossen nur links.
A|…
A|Richtig. Links. …Danke.
I|Ich habe die Zählung gemacht. Von hundertzwölf Namen an der Wand kennt er noch neunzehn.
J|Ich kenn alle. Und {NAME} auch.
I|Die Toten und die Lebenden an der Wand bleiben. Nur er selbst geht.
J|Warum er? Er redet doch die ganze Zeit.
I|Über alle anderen. Nie über sich.
J|Reden wir eben über ihn.
J|Er trinkt den Tee kalt, weil er ihn immer vergisst. Er sagt Mädchen, als wäre es ein Vorname.
J|Er hat mir Blinken beigebracht. Er hat nie gefragt, ob ich Zeit habe, er hat einfach gewartet.
I|Er summt links vom Ton. Er bedankt sich bei der Uhr, wenn sie schlägt.
P|Tarnsand: Randverlust gestoppt. Messprotokoll 44.
J|Ida. Du hast die zweite Strophe gesungen. Vorhin. Ganz.
I|Ich habe gesummt.
J|Du hast gesungen. Mit Worten. Greta hat die nur ihm vorgesungen.
J|Und er hat sie nur mir beigebracht.
I|Leitung ist schlecht. Ich verstehe dich kaum.
J|Tu nicht so. Die Leitung ist glasklar.
A|Mädchen, lass sie. Jeder darf eine verschlossene Kammer haben.
J|Sie weiß, wie spät es bei mir ist. Sie weiß von der Treppe.
I|…Heute schließe ich früher.
I|Bitte verzeiht.
P|Messprotokoll 47. Sprecherin an Platz 7: Stimmprofil geprüft.
P|Abgleich mit Sprecherin Juno: Übereinstimmung 96 Prozent.
P|Vermutlich Messfehler. Wiederholung angeordnet.
P|Wiederholung: 96 Prozent.
J|Ich hab das gehört. {NAME} hat das auch gehört.
I|Bloß alte Geräte. Alle Frauenstimmen klingen gleich durch Kupfer.
J|Wie lautet mein zweiter Vorname?
I|Das ist albern.
J|Den weiß nur meine Mutter. Sag ihn mir.
I|Leise jetzt. …Marei.
I|Bitte frag nicht weiter. Es gibt Antworten, die etwas kaputt machen, wenn sie zu früh kommen.
J|Bist du meine Oma? Irgendeine Tante?
I|Nein.
J|Was dann?
I|Jemand, der sehr lange auf diese Nächte gewartet hat.
A|Lass gut sein. Die lügt nicht. Die lässt nur weg.
S|…frag sie, wer ich war…
I|Du warst gar nichts.
S|…ich war alles, was keiner aufgehoben hat…
J|Es ist lange her. Ich bin jetzt sechsundzwanzig. Ich arbeite in einem Keller voller Kupfer.
J|Die Station heißt Tiefzeit. Wir messen, wo die Welt dünn wird.
J|Am ersten Tag gaben sie mir einen Ordner. Messprotokolle. Nummer 1 bis 47.
J|Ich kannte jedes Wort. Ich hatte sie als Kind gehört.
J|Das Seltsame: Sie sind noch gar nicht geschrieben. Datum: in sieben Jahren.
J|Die Handschrift am Rand ist meine.
I|Endlich. Du hast den Ordner also bekommen.
J|Du wusstest das.
I|Ich habe ihn auch bekommen.
P|Messprotokoll 52. Die Stille beschleunigt. Ganze Jahrzehnte werden durchsichtig.
P|Im Raster 1911 bis 1914: nur noch Umrisse.
A|Ich höre keine Möwen mehr. Hat es Möwen gegeben?
J|Viele. Freche.
P|Modell: Ein einziger Zuhörer kann sie halten. Aber jemand muss ihn mit den Stimmen verbinden.
P|Erstverbindung: Oktober 1958, Fernamt Nord, Platz 7, drei Uhr sieben.
J|Wenn dort niemand einsteckt, habe ich als Kind nur Rauschen gehört.
J|Ich rechne es durch: kein Anselm. Keine Wand. Keine Margarethe. Niemand, der {NAME} erreicht.
J|Und im Personalbuch von 1958 steht an Platz 7 niemand. Bis heute Morgen.
I|…
I|Ich kam ohne Papiere. Nur mit dem Lied und dem abgebrochenen Zahn.
J|Bitte sag ehrlich: Kann man zurück?
I|…
J|Kann man ZURÜCK, Ida?
I|Hin, ja.
J|Meine Mutter macht Linsen. Ich habe zwei Teller gegessen.
J|Sie fragt, seit wann ich Linsen mag.
J|Beim Essen hab ich ihr meine Liste gegeben. Alle Namen. Ihrer steht ganz oben, mit allem, was ich weiß.
J|Damit sie bleibt, auch wenn ich nicht mehr komme.
J|Sie hat es nicht verstanden. Sie hat die Liste trotzdem in ihre Schürze gesteckt.
I|Das hat sie dir abgeschaut. Oder du ihr.
J|Eins noch. Tat es weh? Damals?
I|Die Reise nicht. Das erste Frühstück allein, das schon.
J|Würdest du es wieder tun?
J|…dann tu ich's.
P|Messprotokoll 58. Übertragung eines Menschen: eine Richtung. Bestätigt von J.
A|Wohin geht das Mädchen?
I|Eine Nacht im Oktober, von der aus sie zum ersten Mal mit dir reden kann.
A|Dann ist sie ja nicht fort.
A|Juno. Wenn du ankommst: Der Kaffee im Amt ist sicher scheußlich. Trink ihn trotzdem.
J|Kurz, lang, lang. Kurz, lang. Lang, kurz. Lang, kurz.
A|Nicht traurig sein, Mädchen. Bald.
A|Sag Greta… nein. Sag {NAME}: Greta behalten.
A|Turm Tarnsand. Letzte Eintragung. Wetter gut, Sicht gut.
A|Post ist gekommen. Die Katze ist satt. Ich weiß heute alle Namen, jeden einzelnen.
A|Ich gehe jetzt hinunter.
I|…Er ist in seinem Sessel eingeschlafen. Mit neunundfünfzig. Ganz gewöhnlich.
I|Nicht die Stille. Nur das Alter. Das ist ein Unterschied, und er ist groß.
J|Ich bin da. Fernamt Nord. Es riecht nach Bohnerwachs.
J|Sie haben mich sofort genommen. Man braucht dringend jemanden für die Nächte.
J|Wie soll ich hier heißen?
I|Wie du heißt? Das weißt du.
I|Ich bin jetzt alt. Ich rufe aus einem Zimmer mit Blick auf Wasser.
I|Sechsundvierzig Jahre lang habe ich gewartet, ob ich etwas falsch gemacht habe.
I|Einmal hätte ich mich beinahe verraten. Du warst sehr hartnäckig, mit sechzehn, siebzehn.
I|Ich durfte dir nichts sagen. Wer vorher weiß, was er opfert, legt vielleicht auf.
I|Trude ist zurück. Sie hat drei Enkel und hört immer noch alles.
I|Was die Margarethe angeht: Sie hängt als Bild im Museum von Husum. Mit Jahreszahl.
I|Und in einer Schule wird in vielen Jahren ein Junge sitzen, der beim Lachen schnaubt.
I|Ich werde ihn nicht sehen. {NAME} vielleicht.
I|Was jetzt kommt, ist für dich. Nur für dich.
I|Ich muss dir noch etwas sagen.
I|Ich kann die Stille nicht besiegen. Niemand kann das. Man kann ihr nur immer etwas vorenthalten.
I|Du hast nichts getan als zuzuhören. Glaub nicht, das sei wenig.
I|Dreihundert Mal hast du dich vorgebeugt.
I|Geh deine Liste durch. Die Leute, die du lange nicht genannt hast.
I|Einen davon ruf an. Nicht morgen.
S|Irgendwann legen alle auf…
I|Ja. Und dann nimmt wieder jemand ab.
S|…und wenn nicht…
I|…
I|Richtig gefragt. Das entscheidest nicht du und nicht ich. Das entscheidet, wer als Nächstes zuhört.
I|Eine Leitung lasse ich offen. Sie führt nicht zu mir.
I|Irgendwann wirst du darauf nicht hören, sondern sprechen müssen.
I|Du wirst wissen, wann. Kurz, lang, lang.
I|…
A|…Turm an alle. Wer spricht da? Ich höre ein Kind.
I|Ruhe. Hier Fernamt. Auf Buchse Null brennt ein Lämpchen.
I|…ich stecke ein.
S|…
J|Hallo? Ist das an? Ich hab auf dem Dachboden ein Funkgerät gefunden.
`.trim().split('\n').map(z => [z.slice(0, 1), z.slice(2)]);
