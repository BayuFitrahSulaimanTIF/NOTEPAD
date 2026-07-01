/*
  Pisces AI v4 - Enhanced Smart Offline Language Machine for NOTEPAD WebView/PWA
  Pure JavaScript, no API, no external dependencies.

  v4 Enhancements over v3:
  - Full conversational memory & context tracking across turns
  - Human-like personality with varied response templates
  - Deep Notepad integration (all notes, stats, categories, dates)
  - Proactive suggestions and follow-up actions
  - Extended chat topics (motivation, jokes, productivity, tips)
  - Mixed language support (Indo-English naturally)
  - Emotion-aware with empathetic multi-turn responses
  - Typing indicator callback support
  - Rich action system for deeper app integration

  v4.1 Enhancements:
  - Expanded Gen Z slang dictionary (gaul, abbreviations, shortcuts)
  - Confirmation before ALL actions (create, delete, update notes)
  - Lower fuzzy thresholds for better typo & misspelling tolerance
  - Gen Z phrases & informal mixed-language in intent detection
  - Broader LANGUAGE_HINTS for better multi-language detection
  - Smarter entity extraction from informal/noisy input
*/

(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.PiscesAI = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const VERSION = "4.1.0";

  const DEFAULT_CONFIG = {
    appName: "NOTEPAD",
    defaultLanguage: "id",
    askBeforeDelete: true,
    createNoteWithoutDate: false,
    defaultCategory: "Umum",
    unavailableFeatureReplyTemplate:
      "Sayangnya fitur tersebut saat ini belum tersedia, namun fitur yang kamu tanyakan ini adalah ide fitur yang sangat bagus, dev [nama aplikasi] akan menambahkan fitur tersebut secepatnya, mohon bersabarr ya^_^",
    features: [],
    initialNotes: [],
    debug: false,
    onTyping: null
  };

  const MONTHS = {
    id: {
      januari: 0, jan: 0, februari: 1, feb: 1, pebruari: 1, maret: 2, mar: 2,
      april: 3, apr: 3, mei: 4, may: 4, juni: 5, jun: 5, july: 6, juli: 6, jul: 6,
      agustus: 7, agu: 7, aug: 7, september: 8, sep: 8, oktober: 9, okt: 9, oct: 9,
      november: 10, nov: 10, desember: 11, des: 11, dec: 11
    },
    en: {
      january: 0, jan: 0, february: 1, feb: 1, march: 2, mar: 2, april: 3, apr: 3,
      may: 4, june: 5, jun: 5, july: 6, jul: 6, august: 7, aug: 7,
      september: 8, sep: 8, october: 9, oct: 9, november: 10, nov: 10, december: 11, dec: 11
    }
  };

  const DAYS = {
    id: { minggu: 0, ahad: 0, senin: 1, selasa: 2, rabu: 3, kamis: 4, jumat: 5, jumaat: 5, sabtu: 6 },
    en: { sunday: 0, sun: 0, monday: 1, mon: 1, tuesday: 2, tue: 2, wednesday: 3, wed: 3, thursday: 4, thu: 4, friday: 5, fri: 5, saturday: 6, sat: 6 },
    ms: { ahad: 0, isnin: 1, selasa: 2, rabu: 3, khamis: 4, jumaat: 5, sabtu: 6 }
  };

  const LANGUAGE_HINTS = {
    id: ["aku","saya","kamu","tolong","bantu","catat","catatan","hapus","ingatkan","besok","lusa","hari","tanggal","fitur","aplikasi","sedih","marah","bingung","banget","dong","nih","deh","ya","gimana","kenapa","apa","jadwal","kocak","wkwk","anjir","gue","gw","lu","lo","elo","gaul","wibu","slebew","bgt","skrg","dah","udah","gpp","gapapa","mager","otw","ajg","sih","santuy","anjay","nganu","temen","bestie","bro","sobat","alay","ygy","bhay","fomo","bodo","amat","sange","gws","salfok","salfok","mepet","dikit","cie","mana","kpn","dm","ig","fb","tiktok","yta","ytb","pinjem","minjem","modus","bucin","receh","gas","gaskeun","woles","sip","kalem","asw","wkwk"],
    en: ["i","me","you","please","note","notes","delete","remove","remind","tomorrow","today","date","time","feature","app","sad","angry","confused","happy","how","what","joke","funny","help","pls","plz","lol","idk","rn","btw","fyi","tbh","ngl","imo","fr","no cap","sus","based","cringe","bro","dude","fam","slay","bet","vibe","lowkey","highkey","real","actually","literally","basically","chill","goat","w","l","lets go","nice","omg","nvm"],
    ms: ["saya","awak","tolong","catat","nota","padam","ingatkan","esok","lusa","hari","tarikh","masa","ciri","aplikasi","sedih","marah","keliru","gembira","bestie","bro","kawan","kau","aku","kita","fyi","btw"]
  };

  const SLANG_AND_TYPO = {
    "akj":"aku","ak":"aku","aq":"aku","aqu":"aku","gw":"aku","gue":"aku","gua":"aku","w":"aku","ane":"aku","sy":"saya","sya":"saya","saye":"saya","saia":"saya",
    "km":"kamu","kmu":"kamu","lu":"kamu","lo":"kamu","loe":"kamu","elu":"kamu",
    "tlg":"tolong","tlong":"tolong","tlng":"tolong","pliss":"tolong","pls":"tolong",
    "bntu":"bantu","bntuin":"bantu","bantuin":"bantu",
    "gmn":"gimana","gmna":"gimana","gimna":"gimana","gimanaaa":"gimana",
    "knp":"kenapa","kenp":"kenapa","ngapa":"kenapa",
    "yg":"yang","dgn":"dengan","denganq":"dengan","utk":"untuk","buat":"untuk",
    "sm":"sama","sma":"sama","ama":"sama","dg":"dengan",
    "tdk":"tidak","gk":"tidak","ga":"tidak","gak":"tidak","nggak":"tidak","ngga":"tidak",
    "ndak":"tidak","tak":"tidak","bgt":"banget","bngt":"banget","bgtt":"banget",
    "nih":"ini","ni":"ini","tu":"itu","tuh":"itu","trs":"terus","trus":"terus",
    "skrg":"sekarang","skrng":"sekarang","skrang":"sekarang","nnti":"nanti","nti":"nanti",
    "bsk":"besok","besik":"besok","besoq":"besok","esok":"besok","lusa":"lusa",
    "tgl":"tanggal","tgll":"tanggal","tnggal":"tanggal","tangal":"tanggal","tanggalny":"tanggalnya",
    "catet":"catat","catetin":"catat","catetkan":"catat","ctt":"catat","cttin":"catat",
    "not":"note","noted":"note","notes":"note","nota":"note","notepad":"note",
    "judulny":"judulnya","jdul":"judul","judl":"judul","jdl":"judul",
    "deskripsi":"deskripsi","desk":"deskripsi","deskrip":"deskripsi","deskripsinya":"deskripsi",
    "kategori":"kategori","kategory":"kategori","katagori":"kategori","ctgry":"kategori",
    "apusin":"hapus","hapuskan":"hapus","hpus":"hapus","apuss":"hapus","deletein":"hapus",
    "dihapus":"hapus","buangin":"hapus","ilangin":"hapus","hilangin":"hapus",
    "ubah":"edit","ganti":"edit","revisi":"edit","update":"edit","perbarui":"edit",
    "wkwk":"","wkwkwk":"","haha":"","hehe":"","anjay":"","anjir":"","bjir":"",
    "fix":"penting","fr":"serius","btw":"ngomong-ngomong","cmiiw":"koreksi",
    "pls":"please","plz":"please","tmrw":"tomorrow","tmr":"tomorrow","tdy":"today",
    "rn":"now","u":"you","ur":"your","idk":"i do not know","dont":"do not",
    "cant":"cannot","wanna":"want to","gonna":"going to",
    "syg":"saya","awak":"kamu","padamkan":"hapus","padam":"hapus","tarikh":"tanggal","masa":"waktu","ciri":"fitur","esok":"besok",
    "makasih":"terima kasih","thanks":"terima kasih","thx":"terima kasih","ty":"terima kasih","tenkyu":"terima kasih","tq":"terima kasih","mks":"terima kasih","mksh":"terima kasih",
    "sama sama":"sama sama","ok":"oke","oke":"oke","okay":"oke","kk":"oke","sip":"oke","siap":"oke","gas":"oke","gaskeun":"oke","otw":"oke","sip dah":"oke","siap bos":"oke",
    "maap":"maaf","maafin":"maaf","maapkan":"maaf","sorry":"maaf","sori":"maaf","mff":"maaf","mf":"maaf",
    "gpp":"tidak apa-apa","gapapa":"tidak apa-apa","gapap":"tidak apa-apa","gamasalah":"tidak apa-apa",
    "pc":"pusing","pusing":"pusing","puyeng":"pusing",
    "mnt":"mantap","mantab":"mantap","mantepp":"mantap","top":"mantap","jos":"mantap","josss":"mantap","gokil":"mantap",
    "mager":"malas gerak","males":"malas","maless":"malas",
    "sklh":"sekolah","skul":"sekolah","skolah":"sekolah","sekol":"sekolah",
    "mkn":"makan","tdr":"tidur","bobo":"tidur","turu":"tidur",
    "bljr":"belajar","blajar":"belajar","les":"belajar","course":"belajar",
    "otw":"dalam perjalanan","dlmprjln":"dalam perjalanan",
    "cmn":"cuma","cman":"cuma","cm":"cuma","doang":"cuma","doank":"cuma",
    "sbb":"sebab","soalnya":"sebab","soalny":"sebab",
    "sbnr":"sebenarnya","sbnrnya":"sebenarnya","sebenrny":"sebenarnya",
    "pdhl":"padahal","pdhal":"padahal",
    "nganu":"anu","ngapa":"kenapa","ngpain":"kenapa","ngapain":"kenapa",
    "gblk":"bodoh","goblok":"bodoh","bego":"bodoh","tolol":"bodoh","bodor":"bodoh",
    "njir":"anjir","anjay":"","anjir":"","bjir":"","njing":"","ngentot":"","kontol":"","memek":"", 
    "anjeng":"","asu":"","asuu":"","bangsat":"",
    "wkwk":"","wkwkwk":"","wkwkwkwk":"","haha":"","hehe":"","hihi":"","xixi":"","lol":"","lmao":"","lucu":"lucu",
    "sebel":"kesal","keselo":"kesal","kesell":"kesal","gemes":"kesal","gemess":"kesal",
    "gila":"","gilaa":"","gilak":"","edan":"",
    "btw":"ngomong-ngomong","cmiiw":"koreksi jika salah","imo":"menurut saya","imo":"menurutku","tbh":"sejujurnya","ngl":"sejujurnya",
    "rn":"sekarang","now":"sekarang","skrg":"sekarang",
    "bgt":"banget","bngt":"banget","bgtt":"banget","bget":"banget",
    "org":"orang","orangq":"orang","orng":"orang","orang2":"orang-orang",
    "plg":"paling","paling":"paling","palingan":"paling",
    "dlu":"dulu","dul":"dulu","dlu2":"dulu",
    "soalx":"soalnya","soalny":"soalnya","soalnya":"soalnya",
    "dah":"sudah","sdh":"sudah","udh":"sudah","udah":"sudah","ud":"sudah",
    "blm":"belum","blon":"belum","belom":"belum","blum":"belum",
    "msh":"masih","msih":"masih","masihh":"masih",
    "biar":"supaya","biar":"supaya","sprti":"seperti","kyk":"seperti","kayak":"seperti","kaya":"seperti",
    "gabut":"bosan","bosen":"bosan","boring":"bosan","bt":"bosan",
    "santuy":"santai","sante":"santai","santuy":"santai","leha-leha":"santai",
    "cupu":"","norak":"","sok":"sok","sok asik":"sok",
    "slebew":"","sohib":"teman","bestie":"teman","bestny":"teman","temen":"teman","tmn":"teman","sobat":"teman","bro":"teman","brader":"teman","sis":"teman","gan":"teman","om":"teman","tante":"teman",
    "literally":"sebenarnya","literally":"sebenarnya",
    "emg":"memang","emang":"memang","mmg":"memang","memng":"memang",
    "si":"","sih":"","sihh":"","kok":"","dong":"","lah":"","deh":"","doang":"",
    "yaudah":"ya sudah","ywdh":"ya sudah","yasudah":"ya sudah","ywd":"ya sudah",
    "ade":"ada","adaq":"ada","da":"ada","dad":"ada",
    "knp":"kenapa","kenp":"kenapa","knpa":"kenapa",
    "ntr":"nanti","nti":"nanti","nnti":"nanti",
    "aj":"saja","aja":"saja","aw":"hanya","cj":"cuma"
  };

  const STOP_WORDS = new Set([
    "aku","saya","kamu","tolong","please","dong","ya","nih","ini","itu","yang","di","ke","dari","dan","atau","untuk","dengan","sama","aja","saja",
    "mau","ingin","pengen","butuh","bisa","boleh","coba","bantu","buat","kan","dong","deh","lah","sih","banget","serius","ngomong-ngomong",
    "i","me","my","you","your","the","a","an","to","for","and","or","with","on","at","in","of","is","are","am",
    "saya","awak","nak","mahu","boleh","untuk","dan","atau","dengan"
  ]);

  const GREETING_WORDS = ["halo","hai","hey","hi","hello","helo","halo juga","pagi","siang","sore","malam","selamat pagi","selamat siang","selamat sore","selamat malam","assalamualaikum","good morning","good afternoon","good evening","yo","wassup","sup","howdy","hallo","p","pp","testing","test","coba","cobain","hai juga","helow","halo halo","hallo","hallo juga","siang","pagi","sore","malam","selamat","halo gais","hai gais","oy","eh","bro","bang","kak","mas","mbak","yoo"];
  const FAREWELL_WORDS = ["bye","dadah","daah","sampai jumpa","see you","goodbye","bye bye","babay","dadah","nanti lagi","salam","assalamualaikum","dul","dul dulu","cabut","cabut dulu","keluar","misi","permisi","pergi","kelas","bubar","bubaran","cya","cu","nanti ya","salam kenal","salam rindu","dadaah","dadah","daah","byebye","bye bye","sampai nanti","sampai ketemu","met istirahat","met tidur","met malam","met siang","met pagi","take care","tc","da","daa","dada"];
  const THANK_WORDS = ["terima kasih","makasih","thanks","thank","thx","thank you","thanks ya","makasih ya","trimakasih","trimakasih ya","tenkyu","tq","mks","mksh","makasi","makasii","makasih banyak","thanks banget","thanks bro","thanks sis","thanks gan","thanks kak","thanks mas","thanks mbak","thanks bg","thanks kk","thanks bestie","makasih banyak ya","terima kasih banyak","maturnuwun","nuwun","thanks banget","makasih bg","makasih kak","makasih sis","makasih bro"];

  const CONCEPTS = {
    create_note: {
      phrases: ["catat","buat catatan","set note","set catatan","tambah note","tambah catatan","add note","create note","make note","ingatkan","remind me","reminder","jadwalkan","masukkan jadwal","masukin jadwal","simpan catatan","gue mau catat","aku mau catat","tolong catat","tolong buatkan catatan","save this","put this in note","catetin","gue mau catetin","gw mau catet","lu catetin","catetin dong","note in","gw mau note","gw mau buat catatan","gw mau nambah note","tambahin","tambahin catatan","catet ya","catet y","catet dong","catetin ya","catetin y","catet","nyatet","nyatat","buatin catatan","buatin note","bikinin catatan","bikinin note","gw mau inget","ingetin","ingetin gw","gw mau ingetin","jangan lupa","jgn lupa","pls ingetin","plis ingetin","tolong ingetin","reminder ya","reminder y","set reminder","pasang reminder","pasangin reminder","simpen catatan","simpen","nyimpen","gw simpen","gw catet","gw catatin","catat ya","catatin","catetin","catetan","bikin catet","bikin catatan","bikin note","gw mau nulis","nulis catatan","nulis note","add notes","new note","new catatan","catat hari ini","catat besok","catatin besok","catet besok","ingetin besok","ingatkan besok","reminder besok","jadwalin","jadwalin ya","schedule","scedule","plan","rencana","rencanain","catet agenda","catet jadwal","gw mau jadwalin","catet dong","tulis catetan","tulisin","catat ya","catat yaa","catat yuk","catet yuk","catat bro","catet bro","catat sis","catet sis","catat kak","catet kak","minta tolong catetin","tolong catetin","tlng catetin","tlng catat","soal catatan","buat catetan soal","catatan tentang"],
      words: ["catat","catetan","catatan","note","reminder","inget","ingat","ingatkan","ingetin","jadwal","agenda","simpan","set","buat","bikin","tambah","tambahin","add","create","save","masukin","masukkan","nyatet","nyatat","nulis","tulis","rencana","plan","schedule","catetin","catet","catetin","simpen","simpan"]
    },
    delete_note: {
      phrases: ["hapus catatan","hapus note","delete note","remove note","buang catatan","hilangkan catatan","padam nota","delete reminder","hapus reminder","gw mau hapus","gue mau hapus","hapus aja","buang aja","hapus yuk","hapus ya","hapus bro","hapus sis","hapusin","hapusin aja","delete aja","remove aja","ilangin","ilangin catatan","buangin","buangin catatan","apus","apusin","apuss","minta hapus","tolong hapusin","tlng hapus","tlng apusin","hapus note","remove note","delete note","dell note","del note","bantuin hapus","bantu hapus","gw mau hapusin","mau hapusin"],
      words: ["hapus","delete","remove","buang","hilangin","ilangin","buangin","padam","destroy","bersihkan","apus","apusin","hapusin","dell","del","batalin"]
    },
    update_note: {
      phrases: ["edit catatan","ubah catatan","ganti catatan","update note","perbarui note","rename note","ubah judul","edit note","edit aja","ganti aja","ubah aja","gw mau edit","gue mau edit","gw mau ganti","tolong edit","tlng edit","tolong ubah","tlng ubah","revisi catatan","edit dong","ganti dong","ubah dong","revisi dong","koreksi catatan","betulin catatan","benerin catatan","ganti judul","ganti deskripsi","ganti kategori","ganti tanggal","edit judul","edit deskripsi","edit kategori","edit tanggal","ubah judulnya","ganti judulnya","ubah deskripsinya","ganti deskripsinya","update judul","update deskripsi","update kategori","update tanggal","perbaiki catatan","fix note","fixed note"],
      words: ["edit","ubah","ganti","update","perbarui","rename","revisi","modify","koreksi","betulin","benerin","fix","fixed","perbaiki","gantiin","ubahin"]
    },
    search_note: {
      phrases: ["cari catatan","lihat catatan","tampilkan catatan","note apa","ada catatan","search note","find note","show notes","jadwal apa","gw mau cari","gue mau cari","cari dong","cariin","cariin catatan","lihat catatanku","lihat note","lihat catetan","tampilin catatan","tampilin note","show me","show my notes","list catatan","list note","list catetan","daftar catatan","daftar note","catatan apa aja","catetan apa aja","note apa aja","ada catetan apa","ada note apa","apa aja catatannya","tunjukin catatan","tunjukin note","cari note","cari catetan","search catatan","search catetan","cari","search","nyari","nyari catatan","nyari note","note mana","catatan mana","tampilkan catatanku","lihat semua catatan","lihat semua note","semua catatan","semua note","all notes","semua catetan","buka catatan","buka note","buka catetan","buka daftar catatan"],
      words: ["cari","lihat","tampilkan","tampilin","search","find","show","daftar","list","cek","cariin","nyari","tunjukin","buka","semua","mana","apa"]
    },
    feature_query: {
      phrases: ["fitur apa saja","aplikasi ini bisa apa","app ini bisa apa","apa saja yang bisa","ada fitur","bisa tidak","does this app","what features","what can this app do","ciri apa","fiturnya apa","fitur apa aja","app ini punya fitur apa","aplikasi ini punya fitur apa","notepad ini bisa apa","notapad ini bisa apa","kemampuan apa aja","fungsi notepad","fungsi aplikasi","bisa apa aja","ini bisa apa","bisa ngapain","kegunaan app","kegunaan aplikasi","bisa buat apa","kegunaan nya apa","ini gunanya buat apa","buat apa ini","bisa lakuin apa","what can you do","tell me your features","what are your capabilities","what are you capable of","what is this app for","what does this app do","purpose of the app","this app functions","notepad functions","list fitur","fitur apa","app features","ada fitur apa aja"],
      words: ["fitur","feature","ciri","fungsi","kemampuan","bisa","support","tersedia","aplikasi","app","kegunaan","guna","kemampuan","bisa apa","ngapain","lakuin","capabilities","purpose"]
    },
    time_query: {
      phrases: ["jam berapa","hari apa","tanggal berapa","waktu sekarang","current time","what time","today date","tarikh hari ini","sekarang jam berapa","sekarang tanggal berapa","hari ini tanggal berapa","hari ini hari apa","tanggal hari ini","cek jam","cek tanggal","cek waktu","cek hari","lihat jam","lihat tanggal","lihat waktu","jam berapa sekarang","tanggal berapa sekarang","hari apa sekarang","waktu saat ini","waktu sekarang","tunjukin jam","tunjukin tanggal","tunjukin waktu","sekarang","jam","pukul","date today","time now","current date","what day","clock","jam berapa ya","tanggal berapa ya","hari apa ya","today date","date now","show date","show time","what day is it","hari ini tgl berapa","skrg tanggal berapa","sekarang tgl berapa"],
      words: ["jam","waktu","tanggal","hari","time","date","today","sekarang","now","masa","tarikh","pukul","tgl","clock","hari ini","saat ini"]
    },
    app_help: {
      phrases: ["cara pakai","help","bantuan","tutorial","panduan","how to use","cara penggunaan","guide","cara make","cara make nya","cara pake","cara pakenya","cara menggunakan","gimana cara pakai","gimana cara make","gimana cara pake","bagaimana cara","tolong bantu","bantuin","bantu saya","help me","how to","cara kerja","cara kerja aplikasi","petunjuk penggunaan","panduan penggunaan","manual","user manual","panduan pengguna","perjuuk","gw bingung","gue bingung","gagal paham","gagal paham caranya","how to use this","how does this work","help please","please help","i need help","need help","bingung cara","bantuan dong","ajarin","tutorial dong","demo dong","kasih tau cara","demo penggunaan"],
      words: ["cara","pakai","pake","make","bantuan","help","tutorial","panduan","gunakan","petunjuk","bantuin","tolong","manual","guide","penggunaan","pengguna","ajarin","demo"]
    },
    notes_stat: {
      phrases: ["berapa catatan","statistik catatan","total catatan","note stats","jumlah catatan","summary catatan","ringkasan catatan","berapa note","berap catatan","jumlah note","total note","ada berapa catatan","ada berapa note","catatan total","statistik","stats","tampilkan statistik","tampilkan jumlah catatan","berapa banyak catatan","hitungan catatan","banyak catatan","berap semua catatan","cek total catatan","cek statistik catatan","ringkasan","summarize notes","note summary","total notes","how many notes","count notes","show stats"],
      words: ["statistik","stat","total","jumlah","berap","count","summary","ringkasan","hitung","banyak","berapa","semua","all"]
    },
    greet: {
      phrases: ["halo","hai","hey","hi","hello","selamat pagi","selamat siang","selamat sore","selamat malam","good morning","good afternoon","good evening","assalamualaikum","pagi","siang","sore","halo bro","halo sis","halo kak","halo mas","halo mbak","halo bg","hai bro","hai sis","p","pp","tes","testing","test","coba","cobain","helo","helow","hallo","hallo bro","hallo sis","hallo juga","yoo","yo bro","yo sis","eh bro","eh kak","eh","halo gais","hello guys","hai guys","oi","oy","selamat datang","welcome","guys","gais","ges","guise","permisi","misi","misi gan","misi kak","numang nanya","gan","sis","bang","kak","mas bro","selamat pagi bro","selamat siang bro","selamat sore bro","selamat malam bro","selamat pagi sis","selamat siang sis","selamat sore sis","selamat malam sis","pagi bro","pagi sis","pagi kak","siang bro","siang sis","sore bro","sore sis","malam bro","malam sis","malam kak","siang kak"],
      words: ["halo","hai","hey","hi","hello","pagi","siang","sore","malam","assalamualaikum","good","morning","afternoon","evening","helo","hallo","p","pp","tes","test","coba","guys","gais","bro","sis","kak","mas","mbak","bang","gan","bro","permisi","misi","welcome","selamat","datang"]
    },
    farewell: {
      phrases: ["bye","dadah","sampai jumpa","see you","goodbye","bye bye","daah","dadah","dada","dul","dul dulu","cabut","cabut dulu","keluar","misi","permisi","pergi","bubar","bubaran","cya","cu","cu nanti","salam","salam kenal","salam rindu","dadaah","daah","byebye","sampai nanti","sampai ketemu","met istirahat","met tidur","met malam","met siang","met pagi","take care","tc","da","daa","dada","sampai jumpa lagi","jumpa lagi","nanti lagi","nanti ya","kapan kapan","kapan-kapan","sampai kapan kapan","sampai kapan-kapan","gw cabut","gw pergi","gw keluar","mau cabut","mau pergi","mau keluar","gue cabut","gue pergi","gue keluar","mohon diri","pamit","pamit undur diri","undur diri","i gotta go","gotta go","got to go","leave","go now","see you around","see you soon","talk to you later","ttyl","laters"],
      words: ["bye","dadah","jumpa","see you","goodbye","daah","dul","cabut","pergi","keluar","bubar","cya","cu","pamit","mohon diri","undur"]
    },
    thanks: {
      phrases: ["terima kasih","makasih","thanks","thank you","trimakasih","makasi","makasii","tenkyu","tq","mks","mksh","makasih banyak","thanks banget","thanks bro","thanks sis","thanks gan","thanks kak","thanks mas","thanks mbak","thanks bg","thanks kk","thanks bestie","makasih banyak ya","terima kasih banyak","maturnuwun","nuwun","thanks banget","makasih bg","makasih kak","makasih sis","makasih bro","thank you very much","thanks a lot","much appreciated","appreciate it","good thanks","thanks for your help","makasih infonya","makasih bantuannya","mkasih ya","kemakasih","matur suwun","thanks ya","thankyou","makasih kak","makasih mas","makasih mbak","makasih bang","thankyou bro","thankyou sis"],
      words: ["terima","kasih","makasih","thanks","thank","thx","tenkyu","tq","mks","mksh","appreciate","matur","nuwun","suwun"]
    },
    motivation: {
      phrases: ["semangat","motivasi","motivate","kata kata","kata kata motivasi","inspiring","inspirasi","quotes","quote","motto","beri semangat","kasi semangat","kasih semangat","motivasi dong","semangat dong","bikin semangat","ngasih semangat","gw butuh semangat","gue butuh semangat","aku butuh semangat","semangatin","semangati","kata kata bijak","kata mutiara","kata motivasi","kalimat motivasi","pesan motivasi","nasihat","nasehat","motivational","motivate me","inspire me","give me motivation","need motivation","i need motivation","pepatah","petuah","wejangan","kasi wejangan","beri wejangan","motivasi hidup","motivasi kerja","semangat pagi"],
      words: ["semangat","motivasi","motivate","inspirasi","quotes","kata","bijak","motto","encourage","inspire","nasihat","nasehat","pepatah","petuah","wejangan","mutiara","semangatin"]
    },
    joke: {
      phrases: ["lawak","joke","lelucon","cerita lucu","bikin ketawa","humor","funny","kocak","bikin ngakak","cerita humor","lempar joke","kasi joke","kasih joke","joke dong","lawak dong","kocak dong","ngakak","ketawa","tawa","gw mau ketawa","gue mau ketawa","aku mau ketawa","bikin ngakak dong","humor dong","lucu dong","cerita kocak","lawak kocak","comedy","bikin haha","haha dong","canda","candaan","banyolan","guyonan","cerita lucu dong","kasi cerita lucu","jokes","lol","lmao","haha","wkwk","hehe","xixi","crack me up","make me laugh","tell me a joke","tell joke","joke please","iki piye le","garing","receh","dagelan","melawak","anyar dong","cerita fiktif","cerita random","cerita aneh","cerita kocak random","humor receh","garing dong"],
      words: ["lawak","joke","lucu","humor","kocak","ngakak","ketawa","tawa","comedy","funny","lelucon","canda","banyol","guyon","dagelan","receh","garing","lol","lmao","wkwk","haha"]
    },
    productivity: {
      phrases: ["tips produktif","produktivitas","produktif","time management","manajemen waktu","kerja efektif","efektif","tips kerja","tips","tips biar produktif","tips biar efisien","tips agar produktif","tips agar efisien","gimana biar produktif","gimana biar efisien","bagaimana cara efektif","bagaimana cara efisien","atur waktu","ngatur waktu","ngatur jadwal","tipps","produktifitas","efisiensi","bagaimana cara lebih produktif","tips belajar","tips kerja efektif","tips fokus","tips konsentrasi","fokus dong","konsentrasi dong","stay productive","be productive","how to be productive","tips for productivity","self improvement","self development","pengembangan diri","kembangkan diri","atur prioritas","prioritas","skala prioritas","penting","mendesak","efisien","work smarter","gembleng","pelajari skill","naikin skill","up skill"],
      words: ["produktif","produktivitas","tips","efektif","efisien","manajemen","waktu","kerja","fokus","konsentrasi","prioritas","efisiensi","produktifitas","improvement","self development","skill","atur","ngatur"]
    },
    how_are_you: {
      phrases: ["apa kabar","gimana kabar","how are you","kabar","apa khabar","how you doing","kabar bro","kabar sis","gimana keadaan","bagaimana keadaan","how is life","how are things","how have you been","whats up","what's up","wassup","sup","kabar baik","sehat","sehat?", "apa kabarnya","kabar kabar","gimana kabarnya","apa khabar","gimana","gmn","gmn kabar","lagi apa","lagi ngapain","what are you doing","lagi apa sekarang","lagi sibuk apa","how do you do","apa kegiatan","ada apa","lagi pada apa","gimana bro","gimana sis","kabar baik bro","baik bro","baik sis","baik baik aja","alhamdulillah baik","alhamdulillah","alhmdulillah","baik","baik baik","baik baik banget","baek","syukur","aku baik","gw baik","saya baik"],
      words: ["kabar","apa kabar","how","are","you","gimana","bagaimana","keadaan","wassup","sup","whats","doing","life","things","khabar","alhamdulillah","baik","sehat","lagi"]
    },
    weather: {
      phrases: ["cuaca","weather","berapa derajat","panas","hujan","dingin","cek cuaca","cek hujan","cuaca hari ini","cuaca sekarang","sekarang hujan","sekarang panas","today weather","current weather","weather today","weather now","is it raining","is it hot","is it cold","cek suhu","suhu","suhu udara","suhu ruangan","kondisi cuaca","perkiraan cuaca","ramalan cuaca","prakiraan cuaca","cuaca besok","cuaca hari ini panas","cuaca hari ini hujan","cuaca lagi","lagi hujan","lagi panas","angeet","panes","hujanan","gerimis","badai","angin kencang","berawan","mendung","cerah","terang","aduh panas","aduh dingin","pengen ujan","semoga hujan","cek suhu ruangan","berapa suhu","berapa derajat celcius","celcius","fahrenheit"],
      words: ["cuaca","weather","hujan","panas","dingin","angin","berawan","cerah","mendung","suhu","derajat","suhu","gerimis","badai","celcius","fahrenheit","udara","kondisi","ramalan","prakiraan"]
    },
    about_pisces: {
      phrases: ["kamu siapa","siapa kamu","what are you","who are you","kamu apa","ceritain tentang kamu","kenalin diri","perkenalan diri","about you","tell me about yourself","introduce yourself","cerita tentang kamu","ceritakan tentang dirimu","jelasin tentang kamu","kamu itu apa","kamu itu siapa","kenalan dong","kenalan","who are you","tell me who you are","what is your name","siapa namamu","kamu siapa ya","saya mau kenalan","aku mau kenalan","gw mau kenalan","namamu siapa","nama kamu","nama kamu siapa","perkenalkan","perkenalkan diri","perkenalan","deskripsikan dirimu","describe yourself","how would you describe yourself","kamu itu apa sih","kamu itu","kamu itu ai","kamu apa dong","lo siapa","lu siapa","elo siapa"],
      words: ["siapa","kamu","pisces","about","kenal","cerita","tentang kamu","who","are","describe","introduce","perkenalan","nama","namamu","perkenalkan","deskripsi","ai","asisten","offline"]
    },
    about_notepad: {
      phrases: ["notepad apa","apa itu notepad","tentang notepad","about notepad","what is notepad","aplikasi ini apa","jelasin tentang aplikasi","jelasin tentang notepad","notapad itu apa","notapad apa","aplikasi ini","notepad notapad","app ini","tentang aplikasi","pengertian notepad","pengertian notapad","definisi notepad","definisi notapad","informasi notepad","informasi notapad","info notepad","info notapad","deskripsi notepad","deskripsi notapad","ceritain tentang notepad","ceritain tentang notapad","tentang notapad","ini aplikasi apa","notepad adalah","notapad adalah","aplikasi notepad","app notepad","what is this app","tell me about this app","what is this application","what is notapad","about this app","notepad information"],
      words: ["notepad","notapad","aplikasi","tentang","about","app ini","aplikasi ini","informasi","info","definisi","pengertian","deskripsi"]
    }
  };

  const EMOTIONS = {
    sad: ["sedih","sad","down","kecewa","hancur","nangis","cry","capek hati","galau","patah hati","terpuruk","lelah banget","sakit hati","lonely","sendiri","sunyi","sepi"],
    angry: ["marah","kesal","kesel","emosi","angry","mad","annoyed","jengkel","benci","sebel","geram","muak","geregetan"],
    happy: ["senang","bahagia","happy","excited","mantap","asik","asyik","keren","alhamdulillah","yeay","yay","lega","wow","seru","heboh","semangat"],
    confused: ["bingung","confused","pusing","gak ngerti","tidak ngerti","ga paham","tidak paham","lost","keliru","blank","ribet","pusing","puyeng","pusing tujuh keliling"],
    anxious: ["takut","cemas","khawatir","anxious","worried","panik","deg-degan","nervous","overthinking","gelisah","resah"],
    tired: ["capek","lelah","tired","ngantuk","burnout","mager","letih","penat","lesu","lunglai"],
    joking: ["bercanda","joke","lawak","lucu","wkwk","haha","hehe","funny","kocak"],
    grateful: ["bersyukur","syukur","grateful","alhamdulillah","terima kasih ya tuhan","nikmat","rezeki"]
  };

  const EMOJI_RULES = [
    { emoji: "🎂", category: "Ulang Tahun", terms: ["ulang tahun","ultah","birthday","bday","anniversary","milad","sweet seventeen","hbd","party birthday"] },
    { emoji: "🎉", category: "Perayaan", terms: ["perayaan","pesta","party","celebration","rayakan","syukuran","acara bahagia","wisuda"] },
    { emoji: "🏢", category: "Kantor", terms: ["kantor","office","perusahaan","company","kerja","work","meeting kantor","rapat kantor","briefing"] },
    { emoji: "💻", category: "Teknologi", terms: ["laptop","komputer","coding","program","website","web","aplikasi","software","developer","server","data"] },
    { emoji: "📊", category: "Rapat", terms: ["rapat","meeting","presentasi","presentation","diskusi tim","briefing","laporan","report","sidang","seminar"] },
    { emoji: "🪛", category: "Service", terms: ["service","servis","perbaikan","repair","benerin","betulin","elektronik","hp rusak","laptop rusak","barang elektronik","maintenance"] },
    { emoji: "🔧", category: "Perbaikan", terms: ["bengkel","alat","mesin","teknisi","fix","maintenance","tools","montir"] },
    { emoji: "📚", category: "Belajar", terms: ["belajar","study","kuliah","sekolah","kelas","materi","baca","latihan","skripsi","tugas","ujian","exam","quiz","pr","tugas akhir","ta"] },
    { emoji: "📝", category: "Tugas", terms: ["tugas","assignment","deadline tugas","laporan","proposal","makalah","essay","resume","revisi"] },
    { emoji: "⏰", category: "Deadline", terms: ["deadline","batas waktu","due","urgent","mendesak","pengumpulan","submit","kumpul","akhir"] },
    { emoji: "🏥", category: "Kesehatan", terms: ["dokter","doctor","rumah sakit","hospital","klinik","obat","medicine","kontrol","checkup","sakit","health","vaksin"] },
    { emoji: "💊", category: "Obat", terms: ["minum obat","vitamin","tablet","kapsul","resep","farmasi"] },
    { emoji: "✈️", category: "Travel", terms: ["travel","liburan","holiday","pergi","trip","pesawat","airport","bandara","jalan-jalan","jalan jalan","healing"] },
    { emoji: "🧳", category: "Perjalanan", terms: ["packing","koper","hotel","penginapan","check in","check-in","checkout","check out"] },
    { emoji: "💰", category: "Keuangan", terms: ["uang","bayar","tagihan","invoice","transfer","gaji","salary","tabungan","budget","anggaran","hutang","utang","cicilan"] },
    { emoji: "🛒", category: "Belanja", terms: ["belanja","shopping","beli","pesanan","order","checkout","marketplace","barang"] },
    { emoji: "🍽️", category: "Makan", terms: ["makan","dinner","lunch","sarapan","breakfast","restoran","restaurant","warung","cafe","kopi"] },
    { emoji: "🏃", category: "Olahraga", terms: ["olahraga","gym","lari","run","workout","fitness","sepak bola","futsal","basket","renang"] },
    { emoji: "🎮", category: "Hiburan", terms: ["game","gaming","nonton","movie","film","netflix","musik","music","konser","hiburan","genre"] },
    { emoji: "🙏", category: "Ibadah", terms: ["ibadah","sholat","shalat","doa","gereja","masjid","puasa","pengajian","kajian","retreat"] },
    { emoji: "❤️", category: "Personal", terms: ["keluarga","family","pacar","teman","friend","sahabat","mama","papa","ibu","ayah","sayang","cinta"] },
    { emoji: "📌", category: "Umum", terms: ["catatan","note","ingat","penting","agenda","rencana","todo","to do"] }
  ];

  const JOKES = [
    { id: "Aku tuh suka banget sama kamu..., iya kamu yang lagi baca pesan ini. Tapi tenang aja, ini cuma AI yang setia nunggu perintah, bukan nembak cinta.",
      tags: ["lucu","gombal","random"] },
    { id: "Kenapa coding ga pernah bikin kenyang? Soalnya selalu ada bug aja.",
      tags: ["coding","tech","lucu"] },
    { id: "Cinta itu kayak variable lokal, kalo udah keluar scope, ya hilang.",
      tags: ["coding","cinta","tech"] },
    { id: "Kenapa ayam nutup komputer? Soalnya lagi nge-debug.",
      tags: ["coding","tech","lucu"] },
    { id: "Kamu tahu kenapa programmer selalu bawa air mineral? Soalnya mereka butuh hydration untuk debug.",
      tags: ["coding","lucu"] },
    { id: "Saya: 'Bentar lagi selesai.' *5 jam kemudian* Saya: 'Tinggal dikit lagi.'",
      tags: ["coding","realistis"] },
    { id: "Error 404: pacar tidak ditemukan. Silakan coba lagi atau instal ulang.",
      tags: ["cinta","jomblo","lucu"] },
    { id: "Hari ini mau ngoding, eh laptopnya ngambek. Katanya saking banyaknya bug, dia stress.",
      tags: ["coding","tech"] },
    { id: "Katanya sih kopi itu teman setia programmer. Tapi kopi juga yang bikin jantung dag dig dug.",
      tags: ["coding","kopi"] },
    { id: "Aku bukan ChatGPT, aku Pisces versi local yang ngga butuh internet buat bikin kamu senyum.",
      tags: ["pisces","lucu"] }
  ];

  const MOTIVATIONS = [
    "Kita ga perlu sempurna, yang penting jalan terus dan growth setiap hari. Percaya deh, proses ga akan mengkhianati hasil.",
    "Hari ini boleh capek, besok boleh libur, tapi jangan sampe nyerah ya. Kamu lebih kuat dari yang kamu kira.",
    "Ingat, Rome wasn't built in a day. Semua butuh proses. Yang penting konsisten aja, walau jalannya pelan.",
    "Kadang kita lupa kalo diri kita udah sejauh ini. Coba deh liat ke belakang, kamu udah lewatin banyak hal berat. Proud of you!",
    "Yuk semangat! Kesuksesan itu bukan tentang seberapa cepat kamu sampai, tapi seberapa kuat kamu bertahan.",
    "Kalo hari ini berat, gapapa istirahat dulu. Tapi besok bangun lagi, lawan lagi. Kamu pasti bisa.",
    "Jangan bandingin prosesmu sama orang lain. Setiap orang punya timeline nya masing-masing. Kamu tepat waktu di jalanmu sendiri.",
    "Minimal hari ini kamu udah bertahan sampe detik ini. It's already a win. Bentar lagi waktunya istirahat, semangat terus!",
    "Sukses bukan cuma soal seberapa banyak uang yang kamu hasilkan, tapi seberapa banyak impact positif yang kamu tebar.",
    "Pisces percaya kamu bisa lebih baik dari kemarin. Kalau hari ini gagal, besok coba lagi. Ga ada kata menyerah di kamus Pisces."
  ];

  const GREET_RESPONSES = {
    id: [
      "Halo! Ada yang bisa Pisces bantu hari ini? Mau catat sesuatu, cari catatan, atau sekadar ngobrol aja?",
      "Hai hai! 👋 Senang lihat kamu lagi. Ada yang bisa dibantu?",
      "Hey! Selamat datang kembali di NOTAPAD. Ada yang perlu dicatat atau ditanyakan?",
      "Halo! Pisceess siap membantu. Mau ngapain hari ini?",
      "Hai! Kamu datang tepat waktu. Ada yang bisa aku bantu hari ini?"
    ],
    en: [
      "Hello! What can Pisces help you with today? Need to take notes, search something, or just chat?",
      "Hey there! 👋 Happy to see you. How can I assist you today?",
      "Welcome back to NOTAPAD! What can I help you with today?"
    ],
    ms: [
      "Halo! Ada yang Pisces boleh bantu hari ini? Nak catat sesuatu, cari nota, atau sekadar berbual kosong?",
      "Hai hai! 👋 Gembira jumpa awak lagi. Ada yang boleh dibantu?",
      "Hei! Selamat datang kembali ke NOTAPAD. Ada yang perlu dicatat atau ditanyakan?",
      "Halo! Pisces sedia membantu. Nak buat apa hari ini?"
    ]
  };

  const FAREWELL_RESPONSES = {
    id: [
      "Sampai jumpa! Semoga harimu menyenangkan ya. Kapan-kapan main lagi ✨",
      "Dadah! Jangan lupa catat hal-hal penting hari ini ya. Pisces tunggu kamu kembali!",
      "Sampai ketemu lagi! Semua catatanmu aman tersimpan di NOTAPAD. Take care!",
      "Bye bye! Semoga aktivitasmu lancar. Kalo butuh bantuan, Pisces siap kapan aja."
    ],
    en: [
      "Goodbye! Hope you have an amazing day. Come back anytime!",
      "See you later! Don't forget to note down important things today. Pisces will be here!"
    ],
    ms: [
      "Jumpa lagi! Semoga hari awak menyenangkan. Datang lagi ya ✨",
      "Dadah! Jangan lupa catat perkara penting hari ini. Pisces tunggu awak kembali!",
      "Jumpa lagi! Semua nota awak selamat tersimpan di NOTAPAD. Jaga diri!"
    ]
  };

  const THANK_RESPONSES = {
    id: [
      "Sama-sama! Seneng bisa bantu. Ada lagi yang perlu Pisces bantu? 😊",
      "Terima kasih kembali! Kalo ada apa-apa lagi, bilang aja ya.",
      "Happy to help! Jangan sungkan-sungkan ya, Pisces di sini buat bantu kamu.",
      "Sip! Seneng banget kalo kamu puas sama bantuan Pisces."
    ],
    en: [
      "You're welcome! Happy to help. Anything else I can do for you?",
      "Glad I could help! Let me know if you need anything else."
    ],
    ms: [
      "Sama-sama! Gembira boleh bantu. Ada lagi yang Pisces boleh bantu? 😊",
      "Terima kasih kembali! Kalau ada apa-apa lagi, beritahu saya ya.",
      "Sip! Gembira kalau awak puas dengan bantuan Pisces."
    ]
  };

  const HOW_ARE_YOU_RESPONSES = {
    id: [
      "Alhamdulillah, aku baik-baik aja di sini nungguin perintahmu. Gimana kabarmu? Semoga selalu sehat dan happy ya!",
      "Aku? Aku selalu siap 24/7 offline di perangkat kamu, jadi ngga ada kata capek buat Pisces. Kalau kamu gimana kabarnya?",
      "Baik banget! Ada AI offline yang setia nungguin kamu. Udah makan belum hari ini? Jangan lupa jaga kesehatan ya!"
    ],
    en: [
      "I'm doing great! Always ready to help you offline. How about you? Hope you're doing well!",
      "All good here! Just chilling in your device, waiting for your command. How are you today?"
    ],
    ms: [
      "Alhamdulillah, saya baik-baik sahaja di sini menunggu arahan awak. Macam mana kabar awak? Semoga sentiasa sihat dan gembira ya!",
      "Saya sentiasa bersedia 24/7 offline di peranti awak, jadi tiada kata penat untuk Pisces. Kalau awak macam mana kabarnya?",
      "Baik sangat! Ada AI offline yang setia menunggu awak. Dah makan belum hari ini? Jangan lupa jaga kesihatan ya!"
    ]
  };

  const UNKNOWN_CHAT_RESPONSES = {
    id: [
      "Menarik! Ceritain lebih detail dong, biar Pisces bisa bantu lebih lanjut.",
      "Hmm, aku paham arahnya. Bisa kamu jelasin lagi? Biar aku kasih jawaban yang lebih pas.",
      "Oalah, gitu ya. Sayangnya aku masih belajar, tapi coba deh kasih tahu lebih detail biar aku makin paham.",
      "Wah, sayangnya aku terbatas sama data yang ada di perangkat ini. Tapi aku bisa bantu kamu seputar catatan, fitur NOTAPAD, atau sekadar ngobrol santai.",
      "Oke! Aku dengerin. Kamu bisa cerita apa aja kok. Tapi jangan lupa, Pisces jagoan banget soal bantuin catatan dan ngatur jadwal.",
      "Wah gitu ya. Serius deh Pisces pengen bantu lebih, tapi kekuatan aku terbatas sama data offline di HP ini. Tapi tenang, masalah catatan, jadwal, dan tugas, aku jagonya!",
      "Oalah gitu sih. Yaudah kalo gitu kita bahas yang lain aja. Mau catat sesuatu, cari catatan, atau sekadar ngobrol santai?",
      "Sip, aku dengerin. Kamu bisa curhat apa aja kok, ini aman cuma ada di HP kamu. Tapi inget ya, aku jagoan urusan catatan dan jadwal juga hehe.",
      "Hmm menarik juga. Sayangnya aku belum punya data lengkap soal itu. Tapi kalo masalah catatan, jadwal, atau pengingat, aku bisa bantu tuh!"
    ],
    en: [
      "Interesting! Tell me more so I can help you better.",
      "I see where you're going. Could you elaborate a bit? I'd love to help.",
      "I'm still learning, but I'm great with notes, NOTAPAD features, and casual chat!",
      "That sounds interesting! I wish I had more data on that, but I'm an offline AI—but hey, I can definitely help with notes, reminders, and scheduling!"
    ],
    ms: [
      "Menarik! Ceritakan lebih detail, supaya saya boleh bantu lebih lanjut.",
      "Saya faham arahnya. Boleh kamu jelaskan lagi? Saya nak bagi jawapan yang tepat.",
      "Wah, sayangnya saya terhad dengan data offline yang ada. Tapi saya boleh bantu tentang nota, ciri NOTAPAD, atau sekadar berbual santai.",
      "Sip, saya dengar. Awak boleh curhat apa saja kok. Ingat ya, saya handal bab nota dan jadual harian!"
    ]
  };

  const PISCES_INTRO = {
    id: "Halo! Aku Pisces, asisten AI offline pintar yang ada di dalam NOTAPAD. Aku bisa bantu kamu bikin catatan, nyari catatan, ngecek tanggal & waktu, ngasih semangat, bahkan ngobrol santai. Walau tanpa internet, aku tetep bisa bantu kamu, loh. Seru kan? 😊",
    en: "Hello! I'm Pisces, a smart offline AI assistant inside NOTAPAD. I can help you create notes, search notes, check date & time, give you motivation, or just chat. Even without internet, I've got your back. Cool, right? 😊",
    ms: "Halo! Saya Pisces, pembantu AI offline pintar di dalam NOTAPAD. Saya boleh bantu awak buat nota, cari nota, semak tarikh & waktu, beri semangat, atau sekadar berbual santai. Walaupun tanpa internet, saya tetap boleh bantu. Hebat kan? 😊"
  };

  const NOTEPAD_INTRO = {
    id: "NOTAPAD itu aplikasi catatan offline multifungsi! Kamu bisa bikin catatan, ngatur kategori (Tugas, Ide, Penting, Arsip), pin catatan penting, liat kalender, cek tanggal & waktu real-time, pasang pengingat, dan masih banyak lagi. Dan yang paling keren, ada aku, Pisces AI, yang siap bantu kamu kapan aja!",
    en: "NOTAPAD is a multifunctional offline note app! You can create notes, manage categories (Tasks, Ideas, Important, Archive), pin important notes, view calendar, check real-time date & time, set reminders, and much more. And the coolest part—there's me, Pisces AI, ready to help anytime!",
    ms: "NOTAPAD adalah aplikasi nota offline pelbagai fungsi! Awak boleh buat nota, urus kategori (Tugas, Idea, Penting, Arkib), semat nota penting, lihat kalendar, semak tarikh & waktu 'real-time', pasang peringatan, dan banyak lagi. Dan yang paling hebat—saya, Pisces AI, sedia membantu awak bila-bila masa!"
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function mergeConfig(config) {
    const merged = Object.assign({}, DEFAULT_CONFIG, config || {});
    merged.features = Array.isArray(merged.features) ? merged.features : [];
    merged.initialNotes = Array.isArray(merged.initialNotes) ? merged.initialNotes : [];
    return merged;
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function toISODate(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  }

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function addDays(date, days) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    d.setDate(d.getDate() + days);
    return d;
  }

  function safeString(value) {
    if (value == null) return "";
    return String(value);
  }

  function removeDiacritics(text) {
    return safeString(text).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function tokenize(text) {
    return removeDiacritics(safeString(text))
      .toLowerCase()
      .replace(/[“”]/g, '"')
      .replace(/[‘’]/g, "'")
      .replace(/[^a-z0-9_\-\/\.\s"']/gi, " ")
      .split(/\s+/)
      .filter(Boolean);
  }

  function normalizeInput(input) {
    const original = safeString(input);
    let text = removeDiacritics(original)
      .toLowerCase()
      .replace(/[“”]/g, '"')
      .replace(/[‘’]/g, "'")
      .replace(/([a-z])\1{2,}/g, "$1$1")
      .replace(/\s+/g, " ")
      .trim();

    let tokens = text
      .replace(/[^a-z0-9_\-\/\.\s"']/gi, " ")
      .split(/\s+/)
      .filter(Boolean);

    const normalizedTokens = [];
    for (const token of tokens) {
      const t = token.replace(/^['"]|['"]$/g, "");
      if (Object.prototype.hasOwnProperty.call(SLANG_AND_TYPO, t)) {
        const replacement = SLANG_AND_TYPO[t];
        if (replacement) {
          normalizedTokens.push(...replacement.split(/\s+/).filter(Boolean));
        }
      } else {
        normalizedTokens.push(t);
      }
    }

    const normalized = normalizedTokens.join(" ").replace(/\s+/g, " ").trim();
    return { original, text, normalized, tokens: normalizedTokens };
  }

  function levenshtein(a, b) {
    a = safeString(a);
    b = safeString(b);
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    const matrix = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
    for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
    for (let j = 0; j <= b.length; j++) matrix[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        matrix[i][j] = Math.min(
          matrix[i - 1][j] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j - 1] + cost
        );
      }
    }
    return matrix[a.length][b.length];
  }

  function similarity(a, b) {
    a = safeString(a).toLowerCase();
    b = safeString(b).toLowerCase();
    if (!a && !b) return 1;
    if (!a || !b) return 0;
    if (a === b) return 1;
    const maxLen = Math.max(a.length, b.length);
    return 1 - levenshtein(a, b) / maxLen;
  }

  function tokenSimilarity(tokensA, tokensB) {
    if (!tokensA.length || !tokensB.length) return 0;
    let total = 0;
    for (const a of tokensA) {
      let best = 0;
      for (const b of tokensB) best = Math.max(best, similarity(a, b));
      total += best;
    }
    return total / tokensA.length;
  }

  function fuzzyIncludes(text, phrase, threshold) {
    threshold = threshold == null ? 0.72 : threshold;
    text = safeString(text).toLowerCase();
    phrase = safeString(phrase).toLowerCase();
    if (!phrase) return false;
    if (text.includes(phrase)) return true;
    const pTokens = tokenize(phrase);
    const tTokens = tokenize(text);
    if (!pTokens.length || !tTokens.length) return false;
    if (pTokens.length === 1) {
      return tTokens.some(t => similarity(t, pTokens[0]) >= threshold);
    }
    for (let i = 0; i <= tTokens.length - pTokens.length; i++) {
      const windowTokens = tTokens.slice(i, i + pTokens.length);
      if (tokenSimilarity(pTokens, windowTokens) >= threshold) return true;
    }
    return false;
  }

  function scoreConcept(normalizedText, tokens, concept) {
    let score = 0;
    const hits = [];
    for (const phrase of concept.phrases || []) {
      if (normalizedText.includes(phrase)) {
        score += 7;
        hits.push(phrase);
      } else if (fuzzyIncludes(normalizedText, phrase, 0.78)) {
        score += 4;
        hits.push("~" + phrase);
      }
    }
    for (const word of concept.words || []) {
      if (tokens.includes(word)) {
        score += 3;
        hits.push(word);
      } else {
        const close = tokens.find(t => t.length >= 3 && similarity(t, word) >= 0.75);
        if (close) {
          score += 1.5;
          hits.push("~" + word);
        }
      }
    }
    return { score, hits };
  }

  function detectLanguage(tokens) {
    const scores = { id: 0, en: 0, ms: 0 };
    for (const [lang, hints] of Object.entries(LANGUAGE_HINTS)) {
      for (const token of tokens) {
        if (hints.includes(token)) scores[lang] += 2;
        else if (hints.some(h => token.length > 2 && similarity(token, h) >= 0.78)) scores[lang] += 1;
      }
    }
    const ordered = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    return ordered[0][1] > 0 ? ordered[0][0] : "id";
  }

  function detectEmotion(normalizedText) {
    let best = { emotion: "neutral", score: 0, hits: [] };
    for (const [emotion, terms] of Object.entries(EMOTIONS)) {
      let score = 0;
      const hits = [];
      for (const term of terms) {
        if (normalizedText.includes(term)) {
          score += term.includes(" ") ? 4 : 2;
          hits.push(term);
        } else if (fuzzyIncludes(normalizedText, term, 0.8)) {
          score += 1;
          hits.push("~" + term);
        }
      }
      if (score > best.score) best = { emotion, score, hits };
    }
    return best;
  }

  function isQuestion(text) {
    return /\?$/.test(text.trim()) || /\b(apa|apakah|gimana|bagaimana|kenapa|mengapa|kapan|dimana|di mana|siapa|how|what|why|when|where|who|can|could|boleh|bisa|adakah)\b/i.test(text);
  }

  function extractQuoted(original) {
    const result = [];
    const re = /["“”']([^"“”']{2,120})["“”']/g;
    let m;
    while ((m = re.exec(original)) !== null) result.push(m[1].trim());
    return result;
  }

  function parseDate(inputText, now) {
    const base = now ? new Date(now) : new Date();
    const text = removeDiacritics(inputText).toLowerCase();
    const today = startOfDay(base);

    const explicitIso = text.match(/\b(20\d{2}|19\d{2})[-\/\.](0?[1-9]|1[0-2])[-\/\.](0?[1-9]|[12]\d|3[01])\b/);
    if (explicitIso) {
      const y = Number(explicitIso[1]);
      const m = Number(explicitIso[2]) - 1;
      const d = Number(explicitIso[3]);
      return { date: toISODate(new Date(y, m, d)), certainty: 0.99, source: explicitIso[0] };
    }

    const slashDate = text.match(/\b(0?[1-9]|[12]\d|3[01])[-\/\.](0?[1-9]|1[0-2])(?:[-\/\.](20\d{2}|\d{2}))?\b/);
    if (slashDate) {
      let y = slashDate[3] ? Number(slashDate[3]) : today.getFullYear();
      if (y < 100) y += 2000;
      const m = Number(slashDate[2]) - 1;
      const d = Number(slashDate[1]);
      let date = new Date(y, m, d);
      if (!slashDate[3] && date < today) date.setFullYear(date.getFullYear() + 1);
      return { date: toISODate(date), certainty: 0.95, source: slashDate[0] };
    }

    const allMonths = Object.assign({}, MONTHS.id, MONTHS.en);
    const monthNames = Object.keys(allMonths).sort((a, b) => b.length - a.length).join("|");
    const dateMonthRe = new RegExp("\\b(0?[1-9]|[12]\\d|3[01])\\s+(" + monthNames + ")(?:\\s+(20\\d{2}|19\\d{2}|\\d{2}))?\\b", "i");
    const dm = text.match(dateMonthRe);
    if (dm) {
      let y = dm[3] ? Number(dm[3]) : today.getFullYear();
      if (y < 100) y += 2000;
      const m = allMonths[dm[2]];
      const d = Number(dm[1]);
      let date = new Date(y, m, d);
      if (!dm[3] && date < today) date.setFullYear(date.getFullYear() + 1);
      return { date: toISODate(date), certainty: 0.97, source: dm[0] };
    }

    const tanggalOnly = text.match(/\b(?:tanggal|tgl|tarikh|date)\s+(0?[1-9]|[12]\d|3[01])\b/);
    if (tanggalOnly) {
      const d = Number(tanggalOnly[1]);
      let date = new Date(today.getFullYear(), today.getMonth(), d);
      if (date < today) date.setMonth(date.getMonth() + 1);
      return { date: toISODate(date), certainty: 0.78, source: tanggalOnly[0] };
    }

    if (/\b(hari ini|today|sekarang|now)\b/.test(text)) {
      return { date: toISODate(today), certainty: 0.9, source: "today" };
    }
    if (/\b(besok|tomorrow|esok)\b/.test(text)) {
      return { date: toISODate(addDays(today, 1)), certainty: 0.93, source: "tomorrow" };
    }
    if (/\b(lusa|day after tomorrow)\b/.test(text)) {
      return { date: toISODate(addDays(today, 2)), certainty: 0.92, source: "lusa" };
    }
    if (/\b(kemarin|yesterday)\b/.test(text)) {
      return { date: toISODate(addDays(today, -1)), certainty: 0.88, source: "yesterday" };
    }

    const daysLater = text.match(/\b(\d{1,3})\s+(hari|day|days)\s+(lagi|from now|later)\b/);
    if (daysLater) {
      return { date: toISODate(addDays(today, Number(daysLater[1]))), certainty: 0.92, source: daysLater[0] };
    }

    const weeksLater = text.match(/\b(\d{1,2})\s+(minggu|week|weeks)\s+(lagi|from now|later)\b/);
    if (weeksLater) {
      return { date: toISODate(addDays(today, Number(weeksLater[1]) * 7)), certainty: 0.9, source: weeksLater[0] };
    }

    if (/\b(minggu depan|next week)\b/.test(text)) {
      return { date: toISODate(addDays(today, 7)), certainty: 0.75, source: "next week" };
    }

    const allDays = Object.assign({}, DAYS.id, DAYS.en, DAYS.ms);
    const dayNames = Object.keys(allDays).sort((a, b) => b.length - a.length).join("|");
    const dayRe = new RegExp("\\b(" + dayNames + ")\\b(?:\\s+(depan|next))?", "i");
    const dayMatch = text.match(dayRe);
    if (dayMatch) {
      const target = allDays[dayMatch[1]];
      const current = today.getDay();
      let diff = (target - current + 7) % 7;
      if (diff === 0 || dayMatch[2]) diff += 7;
      return { date: toISODate(addDays(today, diff)), certainty: dayMatch[2] ? 0.9 : 0.73, source: dayMatch[0] };
    }

    return { date: null, certainty: 0, source: null };
  }

  function cleanTitleCandidate(text) {
    let t = safeString(text).trim();
    t = t.replace(/\b(tolong|please|pls|plz|aku|gw|gue|ane|saya|kamu|lu|lo|elo|kita|bantu|bantuin|mau|ingin|pengen|kepingin|butuh|buatkan|buatin|bikinin|bikin|buat|set|catat|catetan|catetin|catatin|catet|nyatet|nyatat|note|reminder|ingatkan|ingetin|jadwalkan|jadwalin|simpan|simpen|add|create|create new|make|save|delete|hapus|hapusin|apus|apusin|remove|padam|buang|buangin|ilangin|cari|search|find|tampilin|tunjukin|list)\b/gi, " ");
    t = t.replace(/\b(hari ini|hari ini tgl|besok|tomorrow|esok|lusa|minggu depan|next week|next month|tanggal|tgl|date|tarikh)\b/gi, " ");
    t = t.replace(/\b(sekarang|today|now|saat ini|nanti|ntr|nti|sore|pagi|siang|malam|tadi|kemarin|yesterday)\b/gi, " ");
    t = t.replace(/\b\d{1,2}[\/\-\.]\d{1,2}(?:[\/\-\.]\d{2,4})?\b/g, " ");
    t = t.replace(/\b\d{4}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2}\b/g, " ");
    t = t.replace(/\b(tentang|soal|untuk|dengan|yang|yg)\b/gi, " ");
    t = t.replace(/\s+/g, " ").trim();
    t = t.replace(/^[:\-–—,\.\s]+|[:\-–—,\.\s]+$/g, "");
    if (t.length > 80) {
      const parts = t.split(/[,.]| dan | lalu | terus | kemudian | trus | trs /i).map(x => x.trim()).filter(Boolean);
      t = parts.sort((a, b) => b.length - a.length)[0] || t.slice(0, 80);
    }
    return titleCaseSoft(t || "Catatan Baru");
  }

  function titleCaseSoft(text) {
    const small = new Set(["dan","atau","di","ke","dari","untuk","dengan","the","of","and","or","to","for"]);
    return safeString(text).split(/\s+/).map((w, i) => {
      const lower = w.toLowerCase();
      if (i > 0 && small.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    }).join(" ").trim();
  }

  function extractAfterLabel(text, labels, allLabels) {
    const all = (allLabels || labels).map(l => l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).sort((a, b) => b.length - a.length);
    const targetPattern = labels.map(l => l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
    const stopPattern = all.join("|");
    const re = new RegExp("(?:" + targetPattern + ")\\s*(?:nya)?\\s*[:=\-–—]?\\s*([^,;\\n|]+?)\\s*(?=(?:" + stopPattern + ")\\s*(?:nya)?\\s*[:=\-–—]|$|[,;\\n|])", "i");
    const match = safeString(text).match(re);
    return match ? match[1].trim() : "";
  }

  function inferEmojiFromTitle(title) {
    const normalized = normalizeInput(title).normalized;
    let best = { emoji: "📌", category: "Umum", score: 0, hits: [] };
    for (const rule of EMOJI_RULES) {
      let score = 0;
      const hits = [];
      for (const term of rule.terms) {
        if (normalized.includes(term)) {
          score += term.includes(" ") ? 5 : 3;
          hits.push(term);
        } else if (fuzzyIncludes(normalized, term, 0.86)) {
          score += 1.5;
          hits.push("~" + term);
        }
      }
      if (score > best.score) best = { emoji: rule.emoji, category: rule.category, score, hits };
    }
    return best;
  }

  function inferCategoryFromTitle(title, providedCategory) {
    if (providedCategory) return titleCaseSoft(providedCategory);
    const e = inferEmojiFromTitle(title);
    return e.category || "Umum";
  }

  function extractNoteFields(originalText, normalizedText, dateInfo, config) {
    const quoted = extractQuoted(originalText);

    const allNoteLabels = [
      "nama catatan","nama note",
      "judul","title",
      "deskripsi","description","isi","detail","keterangan",
      "kategori","category","tag","label",
      "tanggal","date","tgl","tarikh"
    ];

    const titleLabel = extractAfterLabel(originalText, ["judul","title","nama catatan","nama note"], allNoteLabels);
    const descLabel = extractAfterLabel(originalText, ["deskripsi","description","isi","detail","keterangan"], allNoteLabels);
    const categoryLabel = extractAfterLabel(originalText, ["kategori","category","tag","label"], allNoteLabels);
    const dateLabel = extractAfterLabel(originalText, ["tanggal","date","tgl","tarikh"], allNoteLabels);

    let title = "";
    if (titleLabel) title = titleLabel;
    else if (quoted.length) title = quoted[0];
    else {
      let candidate = originalText;
      const splitters = [/\b(?:tentang|soal|untuk|buat)\b/i, /[:\-–—]/];
      for (const splitter of splitters) {
        const parts = candidate.split(splitter).map(x => x.trim()).filter(Boolean);
        if (parts.length > 1) {
          candidate = parts.slice(1).join(" ");
          break;
        }
      }
      title = cleanTitleCandidate(candidate);
    }

    const description = descLabel || cleanDescription(originalText, title);
    const category = inferCategoryFromTitle(title, categoryLabel || config.defaultCategory);
    const emojiInfo = inferEmojiFromTitle(title);

    let date = dateInfo.date;
    if (dateLabel) {
      const parsed = parseDate(dateLabel, new Date());
      if (parsed.date) date = parsed.date;
    }

    return {
      title: title || "Catatan Baru",
      description: description || title || "Catatan Baru",
      category,
      emoji: emojiInfo.emoji,
      emojiReason: emojiInfo,
      date
    };
  }

  function cleanDescription(originalText, title) {
    let desc = safeString(originalText).trim();
    desc = desc.replace(/\b(?:ya|oke|okey|siap)\s*[,.]?\s*(?:buat|bikin|catat|catatin|catetin|nyatet|lanjut|lanjutkan)?\s*(?:catatan|note|reminder)?\s*/gi, "").trim();
    desc = desc.replace(/\b(?:judul|title|nama catatan|nama note|kategori|category|tag|label|tanggal|date|tgl|tarikh)\s*(?:nya)?\s*[:=\-–—]?\s*(?:[^,;\\n|]+[,;\\n|]?\s*)*/gi, "").trim();
    desc = desc.replace(/\b(tolong|please)\b/gi, "").trim();
    if (title && desc.toLowerCase().startsWith(title.toLowerCase())) desc = desc.slice(title.length).trim();
    desc = desc.replace(/^[:,\-–—;\s]+|[:,\-–—;\s]+$/g, "").trim();
    if (desc.length > 220) desc = desc.slice(0, 220).trim() + "...";
    return desc || title;
  }

  function detectIntent(normalizedText, tokens, dateInfo) {
    const conceptScores = {};
    for (const [name, concept] of Object.entries(CONCEPTS)) {
      conceptScores[name] = scoreConcept(normalizedText, tokens, concept);
    }

    const hasNoteObject = tokens.some(t => ["note","catatan","catetan","nota","catet","catetin","reminder","inget","ingetin","jadwal","agenda","plan","rencana","todo","list","schedule"].includes(t));
    const hasDate = !!dateInfo.date;
    const question = isQuestion(normalizedText);

    if (hasDate && !question) conceptScores.create_note.score += 3;
    if (hasDate && tokens.some(t => ["rapat","meeting","service","belajar","deadline","birthday","ulang","tahun","kantor","ultah","bday","kerja","tugas","skripsi","ujian","exam","quiz","les","kursus","travel","liburan","trip","jalan"].includes(t))) conceptScores.create_note.score += 4;
    if (tokens.some(t => ["catetin","catatin","catet","nyatet","catat","ingetin","remind","schedule","plan","rencana","bikin","buatin","bikinin","nambah","nambahin","simpen"].includes(t)) && !question) conceptScores.create_note.score += 4;
    if (hasNoteObject && tokens.some(t => ["hapus","delete","remove","padam","buang","apus","hapusin","buangin","ilangin","dell","del"].includes(t))) conceptScores.delete_note.score += 6;
    if (hasNoteObject && tokens.some(t => ["edit","ubah","ganti","update","perbarui","revisi","fix","betulin","benerin","gantiin","ubahin"].includes(t))) conceptScores.update_note.score += 6;
    if (hasNoteObject && question && tokens.some(t => ["apa","mana","cari","lihat","show","list","daftar","cek","nyari","cariin","tunjukin","tampilin"].includes(t))) conceptScores.search_note.score += 5;
    if (question && tokens.some(t => ["fitur","feature","ciri","fungsi","bisa","support","tersedia","kemampuan","kegunaan","guna","bisa apa","ngapain","lakuin"].includes(t))) conceptScores.feature_query.score += 5;
    if (question && tokens.some(t => ["jam","waktu","tanggal","hari","time","date","now","sekarang","pukul","tgl","hari ini","saat ini"].includes(t))) conceptScores.time_query.score += 5;

    const ranked = Object.entries(conceptScores).sort((a, b) => b[1].score - a[1].score);
    const [intent, data] = ranked[0];
    const second = ranked[1];
    let confidence = Math.min(0.98, data.score / 12);

    if (data.score < 3) return { intent: "chat", confidence: 0.35, conceptScores };
    if (second && data.score - second[1].score < 1.5) confidence = Math.max(0.45, confidence - 0.15);
    return { intent, confidence, conceptScores };
  }

  function formatDateHuman(iso, lang) {
    if (!iso) return lang === "en" ? "no date" : "belum ada tanggal";
    const [y, m, d] = iso.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    const locale = lang === "en" ? "en-US" : lang === "ms" ? "ms-MY" : "id-ID";
    return date.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }

  function formatCurrentTime(now, lang) {
    const date = now ? new Date(now) : new Date();
    const locale = lang === "en" ? "en-US" : lang === "ms" ? "ms-MY" : "id-ID";
    const day = date.toLocaleDateString(locale, { weekday: "long" });
    const fullDate = date.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
    const time = date.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    if (lang === "en") return `Today is ${day}, ${fullDate}, ${time}.`;
    if (lang === "ms") return `Hari ini ${day}, ${fullDate}, pukul ${time}.`;
    return `Hari ini ${day}, ${fullDate}, pukul ${time}.`;
  }

  function buildUnavailableFeatureReply(appName, template) {
    return safeString(template || DEFAULT_CONFIG.unavailableFeatureReplyTemplate).replace(/\[nama aplikasi\]/g, appName);
  }

  function normalizeFeature(feature) {
    if (typeof feature === "string") {
      return { id: feature.toLowerCase().replace(/\s+/g, "_"), name: feature, aliases: [feature], description: "" };
    }
    return {
      id: feature.id || safeString(feature.name).toLowerCase().replace(/\s+/g, "_"),
      name: feature.name || feature.id || "Fitur",
      aliases: Array.isArray(feature.aliases) ? feature.aliases.concat(feature.name || []) : [feature.name || feature.id || ""],
      description: feature.description || ""
    };
  }

  function matchAppFeature(input, features) {
    const normalized = normalizeInput(input).normalized;
    const tokens = tokenize(normalized).filter(t => !STOP_WORDS.has(t));
    let best = { feature: null, score: 0, hits: [] };
    for (const raw of features || []) {
      const feature = normalizeFeature(raw);
      const candidates = [feature.name, feature.id, feature.description].concat(feature.aliases || []).filter(Boolean);
      let score = 0;
      const hits = [];
      for (const c of candidates) {
        const cNorm = normalizeInput(c).normalized;
        if (!cNorm) continue;
        if (normalized.includes(cNorm)) {
          score += 8;
          hits.push(c);
        } else if (fuzzyIncludes(normalized, cNorm, 0.85)) {
          score += 4;
          hits.push("~" + c);
        } else {
          const cTokens = tokenize(cNorm).filter(t => !STOP_WORDS.has(t));
          const sim = tokenSimilarity(cTokens, tokens);
          if (sim > 0.72) {
            score += sim * 3;
            hits.push("≈" + c);
          }
        }
      }
      if (score > best.score) best = { feature, score, hits };
    }
    return best.score >= 3.5 ? best : { feature: null, score: best.score, hits: best.hits };
  }

  function buildFeatureListReply(features, lang, appName) {
    const list = (features || []).map(normalizeFeature);
    if (!list.length) {
      if (lang === "en") return `${appName} has no feature list connected to Pisces yet. Add features manually through config.features.`;
      if (lang === "ms") return `Senarai ciri ${appName} belum disambungkan ke Pisces. Tambahkan secara manual melalui config.features.`;
      return `Daftar fitur ${appName} belum disambungkan ke Pisces. Tambahkan manual lewat config.features.`;
    }
    const names = list.map(f => `• ${f.name}${f.description ? ` — ${f.description}` : ""}`).join("\n");
    if (lang === "en") return `These are the features I know in ${appName}:\n${names}`;
    if (lang === "ms") return `Ini ciri yang saya tahu dalam ${appName}:\n${names}`;
    return `Ini fitur yang aku tahu di ${appName}:\n${names}`;
  }

  function findNotes(notes, query) {
    const q = normalizeInput(query || "").normalized;
    const qTokens = tokenize(q).filter(t => !STOP_WORDS.has(t));
    const scored = [];
    for (const note of notes || []) {
      const hay = normalizeInput([note.title, note.description, note.category, note.date].filter(Boolean).join(" ")).normalized;
      let score = 0;
      if (q && hay.includes(q)) score += 10;
      if (qTokens.length) score += tokenSimilarity(qTokens, tokenize(hay)) * 8;
      if (note.title && fuzzyIncludes(hay, note.title, 0.92)) score += 1;
      if (score > 1.5) scored.push({ note, score });
    }
    return scored.sort((a, b) => b.score - a.score).map(x => x.note);
  }

  function extractDeleteQuery(original, normalized, dateInfo) {
    let q = original;
    q = q.replace(/\b(tolong|please|aku|saya|mau|ingin|pengen|hapus|delete|remove|buang|hilangkan|padam|catatan|note|reminder|yang|tentang|judul|berjudul)\b/gi, " ");
    q = q.replace(/\s+/g, " ").trim();
    const titleLabel = extractAfterLabel(original, ["judul","title","nama","berjudul"]);
    const quoted = extractQuoted(original);
    return {
      text: cleanTitleCandidate(titleLabel || quoted[0] || q || normalized),
      date: dateInfo.date,
      raw: original
    };
  }

  function buildNoteReply(note, lang, mode) {
    const dateHuman = formatDateHuman(note.date, lang);
    if (lang === "en") {
      return `${mode === "reminder" ? "Reminder" : "Note"} prepared.\n\n${note.emoji} ${note.title}\nDate: ${dateHuman}\nCategory: ${note.category}\nDescription: ${note.description}`;
    }
    if (lang === "ms") {
      return `${mode === "reminder" ? "Peringatan" : "Nota"} berjaya disediakan.\n\n${note.emoji} ${note.title}\nTarikh: ${dateHuman}\nKategori: ${note.category}\nDeskripsi: ${note.description}`;
    }
    return `${mode === "reminder" ? "Reminder" : "Catatan"} berhasil disiapkan.\n\n${note.emoji} ${note.title}\nTanggal: ${dateHuman}\nKategori: ${note.category}\nDeskripsi: ${note.description}`;
  }

  function buildClarificationReply(intent, missing, lang) {
    if (intent === "create_note" && missing.includes("date")) {
      if (lang === "en") return "I can create the note, but what date should I set for it?";
      if (lang === "ms") return "Saya boleh buat nota itu, tapi tarikh mana yang perlu digunakan?";
      return "Aku bisa buat catatannya, tapi tanggalnya mau diset kapan?";
    }
    if (lang === "en") return "I need one more detail so I can do that correctly.";
    if (lang === "ms") return "Saya perlukan satu butiran lagi supaya dapat melakukannya dengan tepat.";
    return "Aku butuh satu detail lagi supaya bisa memprosesnya dengan tepat.";
  }

  function buildEmotionReply(emotion, lang, original, context) {
    if (emotion === "sad") {
      if (lang === "en") return "I'm sorry you're feeling that way. I'm here with you—tell me what happened, and we can sort it out slowly.";
      if (lang === "ms") return "Saya faham kamu sedang sedih. Saya ada di sini—ceritakan pelan-pelan, kita cuba susun sama-sama.";
      return "Aku paham kamu lagi sedih. Aku temenin ya—cerita pelan-pelan aja, nanti kita urai bareng. Kadang lega kalo cerita itu cara terbaik buat entengin beban.";
    }
    if (emotion === "angry") {
      if (lang === "en") return "I get that you're upset. Let's slow it down for a moment so we can respond clearly instead of reacting too fast.";
      if (lang === "ms") return "Saya faham kamu sedang marah. Kita tenangkan dulu sedikit supaya keputusan kamu tetap jelas.";
      return "Aku paham kamu lagi kesal. Tarik napas dulu sebentar ya, biar kita bisa mikir jernih dan nggak kebawa emosi. Kadang lebih baik diem dulu daripada nyesel kemudian.";
    }
    if (emotion === "happy") {
      if (lang === "en") return "That's really nice to hear. I'm happy for you! Want to turn it into a note or plan something from it?";
      if (lang === "ms") return "Seronok dengar itu. Saya ikut gembira! Nak jadikan ini nota atau rencana?";
      return "Wah, senang dengarnya. Aku ikut happy! Mau ini dijadiin catatan atau rencana juga? Biar makin berkesan gitu loh.";
    }
    if (emotion === "confused") {
      if (lang === "en") return "No worries. Tell me which part feels confusing, and I'll break it down in simpler steps.";
      if (lang === "ms") return "Tak apa. Beritahu bahagian mana yang mengelirukan, saya jelaskan satu-satu dengan mudah.";
      return "Santai, nggak apa-apa bingung. Kasih tahu bagian mana yang bikin pusing, nanti aku jelasin satu-satu pakai bahasa gampang. Aku di sini kok.";
    }
    if (emotion === "anxious") {
      if (lang === "en") return "That sounds stressful. Let's separate what you can control now from what can wait.";
      if (lang === "ms") return "Kedengarannya agak menekan. Kita pisahkan dulu mana yang boleh dikawal sekarang dan mana yang boleh menunggu.";
      return "Kedengarannya bikin kepikiran. Kita pisahin dulu ya: mana yang bisa kamu kontrol sekarang, dan mana yang bisa nunggu. Jangan ambil beban yang belum terjadi.";
    }
    if (emotion === "tired") {
      if (lang === "en") return "You sound tired. Maybe we can make this lighter—tell me the most urgent thing first.";
      if (lang === "ms") return "Kamu kedengaran penat. Kita ringankan dulu—beritahu yang paling penting dahulu.";
      return "Kayaknya kamu capek. Kita bikin ringan aja dulu—apa yang paling penting buat dibantu sekarang? Jangan maksain diri, istirahat juga kebutuhan.";
    }
    return null;
  }

  function buildGeneralChatReply(input, lang, emotion) {
    const emotional = buildEmotionReply(emotion, lang, input);
    if (emotional) return emotional;
    if (isQuestion(input)) {
      if (lang === "en") return "I understand the direction of your question. Since I'm offline, I'll answer based on the app data and manual brain rules available here. Can you give me one more specific detail?";
      if (lang === "ms") return "Saya faham arah pertanyaan kamu. Oleh kerana saya offline, saya jawab berdasarkan data aplikasi dan aturan manual yang tersedia. Boleh beri satu detail lagi?";
      return "Aku paham arah pertanyaan kamu. Karena aku offline, aku jawab berdasarkan data aplikasi dan aturan manual yang tersedia. Boleh kasih satu detail lagi biar jawabanku lebih tepat?";
    }
    if (lang === "en") return "I'm listening. You can chat normally, ask about the app, or ask me to create/delete notes in natural language.";
    if (lang === "ms") return "Saya mendengar. Kamu boleh berbual biasa, tanya tentang aplikasi, atau minta saya buat/padam nota dengan bahasa natural.";
    return "Aku dengerin. Kamu bisa ngobrol biasa, tanya fitur aplikasi, atau minta aku bikin/hapus catatan pakai bahasa sehari-hari.";
  }

  function summarizeNotes(notes, lang) {
    if (!notes || !notes.length) {
      if (lang === "en") return "I didn't find any matching notes.";
      if (lang === "ms") return "Saya tidak menemukan nota yang sesuai.";
      return "Aku belum menemukan catatan yang cocok.";
    }
    const lines = notes.slice(0, 8).map((n, i) => `${i + 1}. ${n.emoji || "📌"} ${n.title || "Tanpa Judul"} — ${formatDateHuman(n.date, lang)}${n.category ? ` (${n.category})` : ""}`);
    if (lang === "en") return `I found these notes:\n${lines.join("\n")}`;
    if (lang === "ms") return `Saya menemukan nota berikut:\n${lines.join("\n")}`;
    return `Aku menemukan catatan ini:\n${lines.join("\n")}`;
  }

  function buildNotesStat(notes, lang, context) {
    const total = notes.length;
    const today = toISODate(context.now || new Date());
    const todayNotes = notes.filter(n => n.date === today).length;
    const categories = {};
    notes.forEach(n => { categories[n.category] = (categories[n.category] || 0) + 1; });
    const catStr = Object.entries(categories).map(([cat, count]) => `${cat}: ${count}`).join(", ");

    if (lang === "en") {
      let reply = `📊 You have ${total} note(s) in total. Today there ${todayNotes === 1 ? "is" : "are"} ${todayNotes} note(s).\nCategories: ${catStr}`;
      if (total > 0) reply += `\n\nTip: You can ask me to find notes by title, category, or date!`;
      return reply;
    }
    let reply = `📊 Total kamu punya ${total} catatan. Hari ini ada ${todayNotes} catatan.\nKategori: ${catStr}`;
    if (total > 0) reply += `\n\nKamu bisa minta aku cari catatan berdasarkan judul, kategori, atau tanggal loh!`;
    return reply;
  }

  function pickRandom(arr) {
    if (!arr || !arr.length) return "";
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function buildJokeReply(lang) {
    const joke = pickRandom(JOKES);
    if (lang === "en") {
      return `Here's a little joke for you:\n\n${joke.id || joke}`;
    }
    return `Nih, Pisces kasih joke:\n\n${joke.id || joke}`;
  }

  function buildMotivationReply(lang) {
    const m = pickRandom(MOTIVATIONS);
    if (lang === "en") {
      return `💪 Here's a boost of motivation for you:\n\n"${m}"\n\nKeep going, you're doing great!`;
    }
    return `💪 Semangat! Ini kata-kata buat kamu hari ini:\n\n"${m}"`;
  }

  function buildProductivityTip(lang) {
    const tips = {
      id: [
        "Coba teknik Pomodoro: kerja 25 menit, istirahat 5 menit. Ulang 4 kali, lalu istirahat panjang 15-30 menit. Efektif banget buat jaga fokus!",
        "Bikin to-do list setiap malam sebelum tidur. Besok tinggal eksekusi, ngga perlu pusing mikirin apa yang harus dikerjain.",
        "Prioritasin tugas pake matriks Eisenhower: penting-mendesak, penting-tidak mendesak, tidak penting-mendesak, tidak penting-tidak mendesak.",
        "Multitasking itu mitos! Fokus ke satu tugas dulu sampe selesai, baru pindah ke tugas berikutnya. Hasilnya lebih maksimal.",
        "Istirahat itu penting. Jangan maksain diri terus-terusan. 5 menit jeda setiap 1 jam bisa bikin otak lebih fresh.",
        "Gunakan aturan 2 menit: kalo suatu tugas bisa selesai dalam 2 menit, kerjain sekarang juga. Jangan ditunda."
      ],
      en: [
        "Try the Pomodoro technique: work 25 minutes, rest 5 minutes. Repeat 4 times, then take a long 15-30 minute break. Great for focus!",
        "Make a to-do list every night before bed. Tomorrow you just execute, no need to stress about what to do.",
        "Prioritize tasks using the Eisenhower matrix: urgent-important, not urgent-important, urgent-not important, not urgent-not important.",
        "Multitasking is a myth! Focus on one task until completion, then move to the next. Results are much better.",
        "Rest is important. Don't push yourself too hard. A 5-minute break every hour can refresh your brain."
      ]
    };
    const t = tips[lang] || tips.id;
    return `📋 ${pickRandom(t)}`;
  }

  function buildWeatherReply(lang, now) {
    const hour = (now || new Date()).getHours();
    let timeDesc = "";
    if (hour >= 5 && hour < 11) timeDesc = lang === "en" ? "morning" : "pagi";
    else if (hour >= 11 && hour < 15) timeDesc = lang === "en" ? "afternoon" : "siang";
    else if (hour >= 15 && hour < 18) timeDesc = lang === "en" ? "evening" : "sore";
    else timeDesc = lang === "en" ? "night" : "malam";

    if (lang === "en") return `I can't check real weather offline, but I hope the ${timeDesc} treats you well! ☀️ Don't forget to check the sky outside if you want to know the actual weather.`;
    return `Maaf, aku ngga bisa cek cuaca real-time karena offline. Tapi semoga ${timeDesc} ini menyenangkan buat kamu! ☀️ Coba lihat ke luar jendela aja kalo mau tau cuacanya.`;
  }

  function buildHowAreYouReply(lang) {
    const r = HOW_ARE_YOU_RESPONSES[lang] || HOW_ARE_YOU_RESPONSES.id;
    return pickRandom(r);
  }

  function buildGreetReply(lang, context) {
    const now = context.now || new Date();
    const hour = now.getHours();
    let greet = "";
    if (lang === "en") {
      if (hour < 12) greet = "Good morning";
      else if (hour < 18) greet = "Good afternoon";
      else greet = "Good evening";
    } else {
      if (hour >= 4 && hour < 11) greet = "Selamat pagi";
      else if (hour >= 11 && hour < 15) greet = "Selamat siang";
      else if (hour >= 15 && hour < 18) greet = "Selamat sore";
      else greet = "Selamat malam";
    }
    const r = GREET_RESPONSES[lang] || GREET_RESPONSES.id;
    const resp = pickRandom(r);
    const name = context.userName ? ` ${context.userName}` : "";
    return `${greet}${name}! ${resp}`;
  }

  function buildThankReply(lang) {
    const r = THANK_RESPONSES[lang] || THANK_RESPONSES.id;
    return pickRandom(r);
  }

  function buildFarewellReply(lang) {
    const r = FAREWELL_RESPONSES[lang] || FAREWELL_RESPONSES.id;
    return pickRandom(r);
  }

  function buildAboutPiscesReply(lang) {
    return PISCES_INTRO[lang] || PISCES_INTRO.id;
  }

  function buildAboutNotepadReply(lang) {
    return NOTEPAD_INTRO[lang] || NOTEPAD_INTRO.id;
  }

  class PiscesAI {
    constructor(config) {
      this.config = mergeConfig(config);
      this.notes = clone(this.config.initialNotes || []);
      this.memory = {
        lastInput: "",
        lastIntent: "chat",
        lastAnalysis: null,
        pendingAction: null,
        conversationTurns: [],
        userName: "",
        topics: [],
        lastTopic: "",
        turnCount: 0,
        userMood: "neutral"
      };
      this._typingTimer = null;
    }

    getVersion() {
      return VERSION;
    }

    setAppFeatures(features) {
      this.config.features = Array.isArray(features) ? features : [];
      return this;
    }

    setNotes(notes) {
      this.notes = Array.isArray(notes) ? clone(notes) : [];
      return this;
    }

    addLocalNote(note) {
      const copy = Object.assign({ id: generateId(), createdAt: new Date().toISOString() }, note || {});
      this.notes.push(copy);
      return copy;
    }

    removeLocalNoteById(id) {
      const before = this.notes.length;
      this.notes = this.notes.filter(n => n.id !== id);
      return before - this.notes.length;
    }

    simulateTyping(callback) {
      if (typeof callback === "function") {
        callback(true);
        if (this._typingTimer) clearTimeout(this._typingTimer);
        this._typingTimer = setTimeout(() => callback(false), 400 + Math.random() * 600);
      }
    }

    understand(input, context) {
      context = context || {};
      const now = context.now ? new Date(context.now) : new Date();
      const norm = normalizeInput(input);
      const lang = context.language || detectLanguage(norm.tokens) || this.config.defaultLanguage;
      const dateInfo = parseDate(norm.normalized, now);
      const emotionInfo = detectEmotion(norm.normalized);
      const intentInfo = detectIntent(norm.normalized, norm.tokens, dateInfo);
      const notes = context.notes || this.notes || [];

      const analysis = {
        version: VERSION,
        original: norm.original,
        normalized: norm.normalized,
        tokens: norm.tokens,
        language: lang,
        date: dateInfo,
        emotion: emotionInfo,
        intent: intentInfo.intent,
        confidence: intentInfo.confidence,
        conceptScores: intentInfo.conceptScores,
        isQuestion: isQuestion(norm.original),
        notesCount: notes.length
      };
      this.memory.lastAnalysis = analysis;
      return analysis;
    }

    respond(input, context) {
      context = context || {};
      const now = context.now ? new Date(context.now) : new Date();
      const onTyping = context.onTyping || this.config.onTyping;

      if (onTyping) this.simulateTyping(onTyping);

      const analysis = this.understand(input, context);
      const lang = analysis.language;
      const notes = context.notes || this.notes || [];
      const actions = [];
      let reply = "";
      let entities = {};
      let needsConfirmation = false;
      let needsClarification = false;
      let suggestions = [];

      const userName = context.userName || this.memory.userName;
      if (userName) this.memory.userName = userName;

      this.memory.turnCount++;
      this.memory.lastTopic = analysis.intent;

      if (analysis.emotion && analysis.emotion.score > 0) {
        this.memory.userMood = analysis.emotion.emotion;
      }

      const pendingClarification = this.memory.pendingAction;
      if (pendingClarification?.needsClarification && !context.confirmed && !context._resolvedClarification) {
        const pendingDraft = pendingClarification.entities?.draftNote;
        const pendingActions = pendingClarification.actions || [];
        const clarifyAction = pendingActions.find(a => a.type === "clarify");
        const missing = clarifyAction?.missing || [];
        if (pendingDraft && missing.length > 0 && analysis.intent === "create_note") {
          const newFields = extractNoteFields(analysis.original, analysis.normalized, analysis.date, this.config);
          if (missing.includes("date") && newFields.date) pendingDraft.date = newFields.date;
          if (missing.includes("title") && newFields.title && newFields.title !== "Catatan Baru") pendingDraft.title = newFields.title;
          if (missing.includes("description") && newFields.description) pendingDraft.description = newFields.description;
          if (missing.includes("category") && newFields.category) pendingDraft.category = newFields.category;
          const stillMissing = missing.filter(f => !pendingDraft[f]);
          if (stillMissing.length > 0) {
            needsClarification = true;
            reply = buildClarificationReply("create_note", stillMissing, lang);
            actions.push({ type: "clarify", missing: stillMissing, draftNote: pendingDraft });
            const result = {
              reply, intent: analysis.intent, confidence: analysis.confidence, language: lang,
              emotion: analysis.emotion.emotion, needsConfirmation, needsClarification,
              entities: { note: pendingDraft, draftNote: pendingDraft }, actions, suggestions,analysis: this.config.debug ? analysis : undefined,
              meta: { engine: "PiscesAI", version: VERSION, offline: true, api: false, ui: false }
            };
            this.memory.pendingAction = result;
            return result;
          }
          this.memory.pendingAction = null;
          context._resolvedClarification = true;
        }
      }

      if (analysis.intent === "create_note") {
        const draft = this.memory.pendingAction?.entities?.draftNote;
        const fields = context.confirmed && draft
          ? draft
          : extractNoteFields(analysis.original, analysis.normalized, analysis.date, this.config);
        entities.note = fields;
        if (!fields.date && !this.config.createNoteWithoutDate && !context.confirmed) {
          needsClarification = true;
          reply = buildClarificationReply("create_note", ["date"], lang);
          actions.push({ type: "clarify", missing: ["date"], draftNote: fields });
        } else if (!context.confirmed) {
          needsConfirmation = true;
          if (!fields.date) fields.date = toISODate(now);
          const notePayload = {
            id: generateId(),
            title: fields.title,
            description: fields.description,
            category: fields.category,
            emoji: fields.emoji,
            date: fields.date,
            source: "pisces_ai_v4",
            createdAt: now.toISOString()
          };
          entities.draftNote = notePayload;
          if (lang === "en") {
            reply = `Are you sure you want to create this note?\n\n${buildNoteReply(notePayload, lang, "note")}\n\nReply "yes" or "no".`;
          } else if (lang === "ms") {
            reply = `Adakah kamu pasti mahu buat nota ini?\n\n${buildNoteReply(notePayload, lang, "note")}\n\nBalas "ya" atau "tidak".`;
          } else {
            reply = `Mau aku buatin catatan ini?\n\n${buildNoteReply(notePayload, lang, "note")}\n\nBalas "ya" atau "tidak".`;
          }
          actions.push({ type: "request_create_confirmation", payload: notePayload });
        } else {
          if (!fields.date) fields.date = toISODate(now);
          const notePayload = {
            id: generateId(),
            title: fields.title,
            description: fields.description,
            category: fields.category,
            emoji: fields.emoji,
            date: fields.date,
            source: "pisces_ai_v4",
            createdAt: now.toISOString()
          };
          actions.push({ type: "create_note", payload: notePayload });
          reply = buildNoteReply(notePayload, lang, analysis.normalized.includes("reminder") || analysis.normalized.includes("ingatkan") || analysis.normalized.includes("remind") || analysis.normalized.includes("reminder") ? "reminder" : "note");
          suggestions = [
            "Lihat catatan yang baru dibuat",
            "Buat catatan lagi",
            "Cari catatan lain",
            "Tanya fitur NOTAPAD"
          ];
        }
      } else if (analysis.intent === "delete_note") {
        const query = extractDeleteQuery(analysis.original, analysis.normalized, analysis.date);
        const matches = findNotes(notes, [query.text, query.date].filter(Boolean).join(" "));
        entities.deleteQuery = query;
        entities.matches = matches.slice(0, 5);
        if (this.config.askBeforeDelete && !context.confirmed) {
          needsConfirmation = true;
          actions.push({ type: "request_delete_confirmation", query, matches: matches.slice(0, 5) });
          if (matches.length === 1) {
            const n = matches[0];
            reply = lang === "en"
              ? `I found one matching note: ${n.emoji || "📌"} ${n.title}. Should I delete it?`
              : lang === "ms"
                ? `Saya menemukan satu nota yang sesuai: ${n.emoji || "📌"} ${n.title}. Padam nota ini?`
                : `Aku menemukan satu catatan yang cocok: ${n.emoji || "📌"} ${n.title}. Mau aku hapus catatan ini?`;
          } else if (matches.length > 1) {
            reply = summarizeNotes(matches.slice(0, 5), lang) + (lang === "en" ? "\nWhich one should I delete?" : lang === "ms" ? "\nYang mana perlu dipadam?" : "\nYang mana yang mau dihapus?");
          } else {
            reply = lang === "en"
              ? "I didn't find the exact note to delete. Please mention the title or date more clearly."
              : lang === "ms"
                ? "Saya belum menemukan nota yang tepat untuk dipadam. Sebutkan judul atau tarikhnya dengan lebih jelas."
                : "Aku belum menemukan catatan yang tepat untuk dihapus. Sebutkan judul atau tanggalnya lebih jelas ya.";
          }
        } else {
          const ids = matches.map(n => n.id).filter(Boolean);
          actions.push({ type: "delete_note", query, ids, matches });
          reply = lang === "en"
            ? `Okay, I'm sending a delete request for ${ids.length || matches.length || "the matching"} note(s).`
            : lang === "ms"
              ? `Baik, saya kirim permintaan padam untuk ${ids.length || matches.length || "nota yang sesuai"}.`
              : `Oke, aku kirim perintah hapus untuk ${ids.length || matches.length || "catatan yang cocok"}.`;
        }
      } else if (analysis.intent === "update_note") {
        const query = extractDeleteQuery(analysis.original, analysis.normalized, analysis.date);
        const matches = findNotes(notes, query.text);
        actions.push({ type: "update_note_request", query, matches: matches.slice(0, 5) });
        if (matches.length === 1 && !context.confirmed) {
          const n = matches[0];
          needsConfirmation = true;
          entities.targetNote = n;
          if (lang === "en") {
            reply = `I found this note: ${n.emoji || "📌"} ${n.title}. What should I change? (title/description/category/date)`;
          } else if (lang === "ms") {
            reply = `Saya jumpa nota ini: ${n.emoji || "📌"} ${n.title}. Apa yang perlu diubah? (judul/deskripsi/kategori/tarikh)`;
          } else {
            reply = `Aku nemu catatan ini: ${n.emoji || "📌"} ${n.title}. Bagian mana yang mau diubah? (judul/deskripsi/kategori/tanggal)`;
          }
        } else {
          reply = lang === "en"
            ? "I can help edit a note. Tell me which note and what part should change: title, description, category, or date."
            : lang === "ms"
              ? "Saya boleh bantu edit nota. Sebutkan nota mana dan bahagian apa yang perlu diubah: judul, deskripsi, kategori, atau tarikh."
              : "Aku bisa bantu edit catatan. Sebutkan catatan mana dan bagian apa yang mau diubah: judul, deskripsi, kategori, atau tanggal.";
        }
      } else if (analysis.intent === "search_note") {
        const query = extractDeleteQuery(analysis.original, analysis.normalized, analysis.date);
        let matches = [];
        if (analysis.date.date) matches = notes.filter(n => n.date === analysis.date.date);
        if (!matches.length) matches = findNotes(notes, query.text);
        actions.push({ type: "search_notes", query, matches });
        reply = summarizeNotes(matches, lang);
        if (matches.length > 0) suggestions = ["Hapus salah satu catatan", "Edit catatan", "Buat catatan baru"];
      } else if (analysis.intent === "notes_stat") {
        reply = buildNotesStat(notes, lang, context);
        if (notes.length > 0) suggestions = ["Cari catatan berdasarkan tanggal", "Tampilkan semua catatan", "Buat catatan baru"];
      } else if (analysis.intent === "feature_query") {
        const featureMatch = matchAppFeature(analysis.original, this.config.features);
        entities.featureMatch = featureMatch;
        if (featureMatch.feature) {
          const f = featureMatch.feature;
          actions.push({ type: "feature_found", feature: f });
          reply = lang === "en"
            ? `Yes, ${this.config.appName} has ${f.name}.${f.description ? " " + f.description : ""}`
            : lang === "ms"
              ? `Ya, ${this.config.appName} mempunyai fitur ${f.name}.${f.description ? " " + f.description : ""}`
              : `Ada, ${this.config.appName} punya fitur ${f.name}.${f.description ? " " + f.description : ""}`;
        } else if (/\b(apa saja|what features|bisa apa|fitur apa|fungsi apa|ciri apa)\b/.test(analysis.normalized)) {
          actions.push({ type: "list_features" });
          reply = buildFeatureListReply(this.config.features, lang, this.config.appName);
        } else {
          actions.push({ type: "feature_not_available", rawQuestion: analysis.original });
          reply = buildUnavailableFeatureReply(this.config.appName, this.config.unavailableFeatureReplyTemplate);
        }
      } else if (analysis.intent === "time_query") {
        actions.push({ type: "get_current_datetime", payload: { iso: now.toISOString(), date: toISODate(now) } });
        reply = formatCurrentTime(now, lang);
        suggestions = ["Cek catatan hari ini", "Buat catatan untuk hari ini", "Cari jadwal"];
      } else if (analysis.intent === "app_help") {
        reply = lang === "en"
          ? "You can ask me naturally, for example: 'remind me tomorrow to service my laptop', 'delete the birthday note', or 'does this app have locked notes?'"
          : lang === "ms"
            ? "Kamu boleh tanya secara natural, contohnya: 'ingatkan saya esok servis laptop', 'padam nota ulang tahun', atau 'aplikasi ini ada nota terkunci?'"
            : "Kamu bisa ngomong natural, misalnya: 'besok ingetin aku service laptop', 'hapus catatan ulang tahun', atau 'aplikasi ini ada fitur kunci catatan nggak?'";
        actions.push({ type: "show_help" });
      } else if (analysis.intent === "joke") {
        reply = buildJokeReply(lang);
        actions.push({ type: "joke" });
        suggestions = ["Kasi joke lagi dong", "Motivasi aku", "Tips produktif"];
      } else if (analysis.intent === "motivation") {
        reply = buildMotivationReply(lang);
        actions.push({ type: "motivation" });
        suggestions = ["Kasi semangat lagi", "Tips produktif", "Buat catatan semangat"];
      } else if (analysis.intent === "productivity") {
        reply = buildProductivityTip(lang);
        actions.push({ type: "productivity_tip" });
        suggestions = ["Tips produktif lainnya", "Motivasi aku", "Buat catatan tugas"];
      } else if (analysis.intent === "greet") {
        reply = buildGreetReply(lang, { now, userName });
        actions.push({ type: "greet" });
        suggestions = ["Apa saja fitur NOTAPAD", "Cek catatan hari ini", "Buat catatan baru"];
      } else if (analysis.intent === "farewell") {
        reply = buildFarewellReply(lang);
        actions.push({ type: "farewell" });
      } else if (analysis.intent === "thanks") {
        reply = buildThankReply(lang);
        actions.push({ type: "thanks" });
        suggestions = ["Buat catatan", "Cek tanggal", "Apa aja yang bisa kamu bantu"];
      } else if (analysis.intent === "how_are_you") {
        reply = buildHowAreYouReply(lang);
        actions.push({ type: "chat", topic: "how_are_you" });
        suggestions = ["Kabarku baik", "Buat catatan dong", "Cerita tentang kamu"];
      } else if (analysis.intent === "weather") {
        reply = buildWeatherReply(lang, now);
        actions.push({ type: "weather" });
        suggestions = ["Cek tanggal hari ini", "Buat catatan", "Motivasi aku"];
      } else if (analysis.intent === "about_pisces") {
        reply = buildAboutPiscesReply(lang);
        actions.push({ type: "about_pisces" });
        suggestions = ["Cerita tentang NOTAPAD", "Apa saja fiturnya", "Buat catatan"];
      } else if (analysis.intent === "about_notepad") {
        reply = buildAboutNotepadReply(lang);
        actions.push({ type: "about_notepad" });
        suggestions = ["Apa fitur NOTAPAD", "Cara pakai NOTAPAD", "Buat catatan baru"];
      } else {
        const emotional = analysis.emotion && analysis.emotion.score > 0 ? analysis.emotion.emotion : "neutral";
        reply = buildGeneralChatReply(analysis.original, lang, emotional);
        actions.push({ type: "chat", emotion: emotional });
        if (emotional === "neutral") {
          suggestions = [
            "Apa saja fitur NOTAPAD",
            "Buat catatan baru",
            "Cek tanggal dan waktu",
            "Kasi motivasi dong"
          ];
        }
      }

      const result = {
        reply,
        intent: analysis.intent,
        confidence: analysis.confidence,
        language: lang,
        emotion: analysis.emotion.emotion,
        needsConfirmation,
        needsClarification,
        entities,
        actions,
        suggestions,
        analysis: this.config.debug ? analysis : undefined,
        meta: {
          engine: "PiscesAI",
          version: VERSION,
          offline: true,
          api: false,
          ui: false
        }
      };

      this.memory.lastInput = input;
      this.memory.lastIntent = analysis.intent;
      this.memory.conversationTurns.push({
        input,
        result: clone(Object.assign({}, result, { analysis: undefined })),
        at: new Date().toISOString()
      });
      if (this.memory.conversationTurns.length > 100) this.memory.conversationTurns.shift();
      if (needsConfirmation || needsClarification) this.memory.pendingAction = result;

      return result;
    }

    process(input, context) {
      return this.respond(input, context);
    }

    listDueNotes(dateISO) {
      const target = dateISO || toISODate(new Date());
      return (this.notes || []).filter(n => n.date === target);
    }

    inferEmoji(title) {
      return inferEmojiFromTitle(title);
    }

    parseDate(text, now) {
      return parseDate(text, now || new Date());
    }

    normalize(text) {
      return normalizeInput(text);
    }

    findNotes(query) {
      return findNotes(this.notes, query);
    }

    getConversationSummary() {
      const turns = this.memory.conversationTurns;
      const lastFew = turns.slice(-5).map(t => ({
        input: t.input,
        intent: t.result.intent,
        time: t.at
      }));
      return {
        totalTurns: this.memory.turnCount,
        lastIntent: this.memory.lastIntent,
        lastTopic: this.memory.lastTopic,
        userMood: this.memory.userMood,
        recentContext: lastFew
      };
    }
  }

  function generateId() {
    return "pisces_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 9);
  }

  PiscesAI.create = function (config) { return new PiscesAI(config || {}); };
  PiscesAI.VERSION = VERSION;
  PiscesAI.utils = {
    normalizeInput,
    tokenize,
    similarity,
    levenshtein,
    parseDate,
    inferEmojiFromTitle,
    matchAppFeature,
    findNotes,
    toISODate
  };

  return PiscesAI;
});
