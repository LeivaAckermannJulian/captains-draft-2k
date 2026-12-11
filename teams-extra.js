// Classic (NBA 2K23 list) and All-Time teams. Ratings are approximate and editable in the app.
// Row format: [franchiseCode, season, teamOVR, "POS Name OVR" x5]
(function () {
  const F = {};
  window.DEFAULT_TEAMS.forEach(t => { F[t.id] = t; });
  F.SEA = { name: "Seattle SuperSonics", conf: "W", c1: "#00653a", c2: "#ffc200" };
  F.NJN = { name: "New Jersey Nets", conf: "E", c1: "#002a60", c2: "#c8102e" };

  const P = s => { const a = s.split(" "); return [a.slice(1, -1).join(" "), a[0], parseInt(a[a.length - 1], 10)]; };

  const CLASSIC = [
    ["BOS","1964-65",91,"PG K.C. Jones 80","SG Sam Jones 90","SF John Havlicek 91","PF Tom Heinsohn 82","C Bill Russell 98"],
    ["LAL","1964-65",84,"PG Walt Hazzard 76","SG Jerry West 96","SF Elgin Baylor 94","PF Rudy LaRusso 78","C Leroy Ellis 72"],
    ["LAL","1970-71",88,"PG Gail Goodrich 85","SG Jerry West 93","SF Happy Hairston 78","PF Jim McMillian 80","C Wilt Chamberlain 95"],
    ["MIL","1970-71",90,"PG Oscar Robertson 93","SG Jon McGlocklin 78","SF Bobby Dandridge 82","PF Greg Smith 76","C Kareem Abdul-Jabbar 98"],
    ["NYK","1971-72",89,"PG Walt Frazier 91","SG Earl Monroe 90","SF Bill Bradley 80","PF Dave DeBusschere 87","C Willis Reed 88"],
    ["PHI","1976-77",87,"PG Doug Collins 84","SG World B. Free 83","SF Julius Erving 95","PF George McGinnis 87","C Darryl Dawkins 79"],
    ["MIL","1984-85",84,"PG Paul Pressey 77","SG Sidney Moncrief 88","SF Ricky Pierce 82","PF Terry Cummings 86","C Randy Breuer 72"],
    ["ATL","1985-86",82,"PG Doc Rivers 78","SG Randy Wittman 74","SF Dominique Wilkins 92","PF Kevin Willis 82","C Tree Rollins 76"],
    ["BOS","1985-86",94,"PG Dennis Johnson 85","SG Danny Ainge 80","SF Larry Bird 98","PF Kevin McHale 92","C Robert Parish 90"],
    ["CHI","1985-86",80,"PG Steve Colter 72","SG Michael Jordan 96","SF Orlando Woolridge 80","PF Charles Oakley 84","C Dave Corzine 72"],
    ["LAL","1986-87",93,"PG Magic Johnson 97","SG Byron Scott 84","SF James Worthy 90","PF A.C. Green 80","C Kareem Abdul-Jabbar 90"],
    ["CHI","1988-89",88,"PG John Paxson 76","SG Michael Jordan 98","SF Scottie Pippen 82","PF Horace Grant 80","C Bill Cartwright 74"],
    ["DET","1988-89",89,"PG Isiah Thomas 92","SG Joe Dumars 88","SF Mark Aguirre 83","PF Dennis Rodman 84","C Bill Laimbeer 84"],
    ["CLE","1989-90",81,"PG Mark Price 87","SG Craig Ehlo 76","SF Larry Nance 82","PF Hot Rod Williams 80","C Brad Daugherty 86"],
    ["CHI","1990-91",91,"PG John Paxson 76","SG Michael Jordan 99","SF Scottie Pippen 88","PF Horace Grant 83","C Bill Cartwright 74"],
    ["GSW","1990-91",80,"PG Tim Hardaway 87","SG Mitch Richmond 88","SF Chris Mullin 89","PF Tom Tolbert 70","C Alton Lister 72"],
    ["LAL","1990-91",89,"PG Magic Johnson 95","SG Byron Scott 82","SF James Worthy 88","PF Sam Perkins 82","C Vlade Divac 78"],
    ["POR","1990-91",87,"PG Terry Porter 84","SG Clyde Drexler 94","SF Jerome Kersey 80","PF Buck Williams 83","C Kevin Duckworth 80"],
    ["CHA","1992-93",84,"PG Muggsy Bogues 76","SG Kendall Gill 80","SF Dell Curry 76","PF Larry Johnson 88","C Alonzo Mourning 89"],
    ["CHI","1992-93",91,"PG B.J. Armstrong 78","SG Michael Jordan 98","SF Scottie Pippen 92","PF Horace Grant 82","C Bill Cartwright 72"],
    ["DEN","1993-94",80,"PG Mahmoud Abdul-Rauf 82","SG Robert Pack 76","SF Reggie Williams 76","PF LaPhonso Ellis 80","C Dikembe Mutombo 91"],
    ["HOU","1993-94",90,"PG Kenny Smith 78","SG Vernon Maxwell 79","SF Robert Horry 78","PF Otis Thorpe 82","C Hakeem Olajuwon 98"],
    ["NYK","1994-95",87,"PG Derek Harper 80","SG John Starks 82","SF Anthony Mason 80","PF Charles Oakley 82","C Patrick Ewing 93"],
    ["ORL","1994-95",92,"PG Penny Hardaway 93","SG Nick Anderson 82","SF Dennis Scott 78","PF Horace Grant 82","C Shaquille O'Neal 97"],
    ["CHI","1995-96",95,"PG Ron Harper 78","SG Michael Jordan 99","SF Scottie Pippen 93","PF Dennis Rodman 87","C Luc Longley 72"],
    ["SEA","1995-96",90,"PG Gary Payton 94","SG Hersey Hawkins 79","SF Detlef Schrempf 84","PF Shawn Kemp 92","C Sam Perkins 78"],
    ["MIA","1996-97",86,"PG Tim Hardaway 86","SG Voshon Lenard 76","SF Dan Majerle 78","PF P.J. Brown 78","C Alonzo Mourning 91"],
    ["CHI","1997-98",94,"PG Ron Harper 77","SG Michael Jordan 98","SF Scottie Pippen 92","PF Dennis Rodman 86","C Luc Longley 72"],
    ["LAL","1997-98",90,"PG Nick Van Exel 82","SG Eddie Jones 85","SF Kobe Bryant 82","PF Robert Horry 76","C Shaquille O'Neal 97"],
    ["SAS","1997-98",90,"PG Avery Johnson 76","SG Vinny Del Negro 74","SF Sean Elliott 80","PF Tim Duncan 94","C David Robinson 90"],
    ["UTA","1997-98",91,"PG John Stockton 92","SG Jeff Hornacek 82","SF Bryon Russell 76","PF Karl Malone 95","C Greg Ostertag 70"],
    ["NYK","1998-99",84,"PG Charlie Ward 74","SG Allan Houston 85","SF Latrell Sprewell 86","PF Larry Johnson 80","C Patrick Ewing 86"],
    ["POR","1999-00",88,"PG Damon Stoudamire 80","SG Steve Smith 80","SF Scottie Pippen 86","PF Rasheed Wallace 88","C Arvydas Sabonis 85"],
    ["TOR","1999-00",83,"PG Dee Brown 72","SG Vince Carter 94","SF Tracy McGrady 88","PF Antonio Davis 80","C Kevin Willis 72"],
    ["LAL","2000-01",94,"PG Derek Fisher 76","SG Kobe Bryant 95","SF Rick Fox 74","PF Horace Grant 76","C Shaquille O'Neal 99"],
    ["PHI","2000-01",86,"PG Eric Snow 76","SG Allen Iverson 97","SF Aaron McKie 77","PF Tyrone Hill 80","C Dikembe Mutombo 88"],
    ["NJN","2001-02",87,"PG Jason Kidd 94","SG Kerry Kittles 80","SF Keith Van Horn 80","PF Kenyon Martin 85","C Todd MacCulloch 72"],
    ["SAC","2001-02",89,"PG Mike Bibby 86","SG Doug Christie 80","SF Peja Stojakovic 90","PF Chris Webber 92","C Vlade Divac 84"],
    ["DAL","2002-03",88,"PG Steve Nash 90","SG Nick Van Exel 80","SF Michael Finley 85","PF Dirk Nowitzki 94","C Raef LaFrentz 76"],
    ["PHX","2002-03",84,"PG Stephon Marbury 88","SG Penny Hardaway 82","SF Shawn Marion 90","PF Amar'e Stoudemire 84","C Tom Gugliotta 72"],
    ["DET","2003-04",89,"PG Chauncey Billups 87","SG Richard Hamilton 87","SF Tayshaun Prince 82","PF Rasheed Wallace 88","C Ben Wallace 90"],
    ["LAL","2003-04",92,"PG Gary Payton 84","SG Kobe Bryant 95","SF Devean George 74","PF Karl Malone 88","C Shaquille O'Neal 97"],
    ["MIN","2003-04",88,"PG Sam Cassell 88","SG Latrell Sprewell 82","SF Wally Szczerbiak 78","PF Kevin Garnett 97","C Ervin Johnson 70"],
    ["PHX","2004-05",92,"PG Steve Nash 94","SG Joe Johnson 84","SF Shawn Marion 90","PF Amar'e Stoudemire 91","C Kurt Thomas 74"],
    ["SAS","2004-05",91,"PG Tony Parker 86","SG Manu Ginobili 90","SF Bruce Bowen 78","PF Tim Duncan 96","C Nazr Mohammed 72"],
    ["MEM","2005-06",80,"PG Damon Stoudamire 76","SG Mike Miller 82","SF Shane Battier 78","PF Pau Gasol 90","C Lorenzen Wright 72"],
    ["MIA","2005-06",89,"PG Jason Williams 78","SG Dwyane Wade 96","SF Antoine Walker 82","PF Udonis Haslem 78","C Shaquille O'Neal 92"],
    ["CLE","2006-07",86,"PG Eric Snow 72","SG Larry Hughes 78","SF LeBron James 97","PF Drew Gooden 80","C Zydrunas Ilgauskas 82"],
    ["GSW","2006-07",83,"PG Baron Davis 88","SG Monta Ellis 80","SF Stephen Jackson 82","PF Al Harrington 80","C Andris Biedrins 77"],
    ["WAS","2006-07",82,"PG Gilbert Arenas 91","SG DeShawn Stevenson 74","SF Caron Butler 85","PF Antawn Jamison 87","C Brendan Haywood 76"],
    ["BOS","2007-08",92,"PG Rajon Rondo 82","SG Ray Allen 89","SF Paul Pierce 92","PF Kevin Garnett 95","C Kendrick Perkins 78"],
    ["DEN","2007-08",85,"PG Allen Iverson 89","SG J.R. Smith 76","SF Carmelo Anthony 91","PF Kenyon Martin 82","C Nene 80"],
    ["HOU","2007-08",87,"PG Rafer Alston 74","SG Tracy McGrady 91","SF Shane Battier 78","PF Luis Scola 76","C Yao Ming 93"],
    ["POR","2009-10",83,"PG Andre Miller 78","SG Brandon Roy 91","SF Nicolas Batum 76","PF LaMarcus Aldridge 88","C Marcus Camby 80"],
    ["CHI","2010-11",88,"PG Derrick Rose 95","SG Keith Bogans 70","SF Luol Deng 84","PF Carlos Boozer 85","C Joakim Noah 85"],
    ["DAL","2010-11",87,"PG Jason Kidd 78","SG Jason Terry 82","SF Shawn Marion 80","PF Dirk Nowitzki 95","C Tyson Chandler 82"],
    ["NYK","2011-12",84,"PG Baron Davis 76","SG Iman Shumpert 74","SF Carmelo Anthony 91","PF Amar'e Stoudemire 88","C Tyson Chandler 86"],
    ["OKC","2011-12",92,"PG Russell Westbrook 91","SG James Harden 87","SF Kevin Durant 97","PF Serge Ibaka 82","C Kendrick Perkins 76"],
    ["MEM","2012-13",84,"PG Mike Conley 84","SG Tony Allen 80","SF Tayshaun Prince 76","PF Zach Randolph 86","C Marc Gasol 90"],
    ["MIA","2012-13",94,"PG Mario Chalmers 74","SG Dwyane Wade 90","SF LeBron James 99","PF Udonis Haslem 74","C Chris Bosh 88"],
    ["IND","2013-14",85,"PG George Hill 80","SG Lance Stephenson 80","SF Paul George 92","PF David West 80","C Roy Hibbert 85"],
    ["LAC","2013-14",90,"PG Chris Paul 95","SG J.J. Redick 82","SF Matt Barnes 76","PF Blake Griffin 93","C DeAndre Jordan 85"],
    ["SAS","2013-14",88,"PG Tony Parker 88","SG Danny Green 78","SF Kawhi Leonard 86","PF Tim Duncan 89","C Tiago Splitter 77"],
    ["CLE","2015-16",92,"PG Kyrie Irving 91","SG J.R. Smith 78","SF LeBron James 98","PF Kevin Love 87","C Tristan Thompson 80"],
    ["GSW","2015-16",95,"PG Stephen Curry 99","SG Klay Thompson 93","SF Harrison Barnes 79","PF Draymond Green 91","C Andrew Bogut 80"],
    ["GSW","2016-17",96,"PG Stephen Curry 97","SG Klay Thompson 91","SF Kevin Durant 98","PF Draymond Green 90","C Zaza Pachulia 75"],
    ["TOR","2018-19",90,"PG Kyle Lowry 87","SG Danny Green 78","SF Kawhi Leonard 97","PF Pascal Siakam 85","C Marc Gasol 85"]
  ];

  const ALLTIME = [
    ["ATL",93,"PG Mookie Blaylock 82","SG Pete Maravich 93","SF Dominique Wilkins 94","PF Bob Pettit 95","C Dikembe Mutombo 88"],
    ["BOS",98,"PG Bob Cousy 93","SG John Havlicek 95","SF Larry Bird 99","PF Kevin McHale 93","C Bill Russell 99"],
    ["BKN",91,"PG Jason Kidd 93","SG Drazen Petrovic 85","SF Richard Jefferson 82","PF Buck Williams 87","C Brook Lopez 82"],
    ["CHA",89,"PG Kemba Walker 88","SG Glen Rice 86","SF Gerald Wallace 82","PF Larry Johnson 88","C Alonzo Mourning 91"],
    ["CHI",98,"PG Derrick Rose 94","SG Michael Jordan 99","SF Scottie Pippen 95","PF Dennis Rodman 90","C Artis Gilmore 87"],
    ["CLE",97,"PG Kyrie Irving 93","SG Mark Price 88","SF LeBron James 99","PF Larry Nance 86","C Brad Daugherty 87"],
    ["DAL",93,"PG Luka Doncic 96","SG Rolando Blackman 86","SF Michael Finley 86","PF Dirk Nowitzki 98","C Tyson Chandler 84"],
    ["DEN",96,"PG Fat Lever 87","SG David Thompson 92","SF Alex English 93","PF Carmelo Anthony 91","C Nikola Jokic 98"],
    ["DET",93,"PG Isiah Thomas 95","SG Joe Dumars 90","SF Grant Hill 91","PF Rasheed Wallace 86","C Bob Lanier 91"],
    ["GSW",98,"PG Stephen Curry 99","SG Klay Thompson 93","SF Rick Barry 94","PF Draymond Green 89","C Wilt Chamberlain 99"],
    ["HOU",97,"PG Calvin Murphy 85","SG James Harden 96","SF Tracy McGrady 94","PF Elvin Hayes 93","C Hakeem Olajuwon 99"],
    ["IND",90,"PG Tyrese Haliburton 88","SG Reggie Miller 94","SF Paul George 92","PF Jermaine O'Neal 86","C Rik Smits 82"],
    ["LAC",91,"PG Chris Paul 96","SG Jamal Crawford 82","SF Kawhi Leonard 94","PF Blake Griffin 93","C DeAndre Jordan 86"],
    ["LAL",99,"PG Magic Johnson 98","SG Kobe Bryant 98","SF Elgin Baylor 95","PF James Worthy 90","C Shaquille O'Neal 99"],
    ["MEM",89,"PG Ja Morant 90","SG Tony Allen 82","SF Rudy Gay 84","PF Pau Gasol 90","C Marc Gasol 91"],
    ["MIA",93,"PG Tim Hardaway 86","SG Dwyane Wade 97","SF Jimmy Butler 92","PF Chris Bosh 90","C Bam Adebayo 88"],
    ["MIL",98,"PG Oscar Robertson 98","SG Ray Allen 88","SF Bobby Dandridge 86","PF Giannis Antetokounmpo 99","C Kareem Abdul-Jabbar 99"],
    ["MIN",92,"PG Stephon Marbury 85","SG Anthony Edwards 92","SF Andrew Wiggins 82","PF Kevin Garnett 98","C Karl-Anthony Towns 90"],
    ["NOP",90,"PG Baron Davis 84","SG Jrue Holiday 85","SF Brandon Ingram 87","PF Zion Williamson 88","C Anthony Davis 96"],
    ["NYK",95,"PG Walt Frazier 94","SG Earl Monroe 90","SF Bernard King 93","PF Dave DeBusschere 90","C Patrick Ewing 95"],
    ["OKC",97,"PG Gary Payton 94","SG Shai Gilgeous-Alexander 97","SF Kevin Durant 98","PF Shawn Kemp 92","C Jack Sikma 87"],
    ["ORL",93,"PG Penny Hardaway 93","SG Tracy McGrady 94","SF Franz Wagner 86","PF Paolo Banchero 88","C Dwight Howard 96"],
    ["PHI",98,"PG Maurice Cheeks 86","SG Allen Iverson 97","SF Julius Erving 98","PF Billy Cunningham 90","C Moses Malone 95"],
    ["PHX",95,"PG Steve Nash 95","SG Devin Booker 92","SF Shawn Marion 90","PF Charles Barkley 96","C Amar'e Stoudemire 91"],
    ["POR",94,"PG Damian Lillard 95","SG Clyde Drexler 95","SF Jerome Kersey 82","PF LaMarcus Aldridge 90","C Bill Walton 93"],
    ["SAC",92,"PG Nate Archibald 92","SG Mitch Richmond 88","SF Peja Stojakovic 88","PF Chris Webber 92","C Domantas Sabonis 88"],
    ["SAS",98,"PG Tony Parker 88","SG Manu Ginobili 90","SF George Gervin 94","PF Tim Duncan 98","C David Robinson 96"],
    ["TOR",90,"PG Kyle Lowry 90","SG DeMar DeRozan 90","SF Vince Carter 94","PF Pascal Siakam 87","C Jonas Valanciunas 80"],
    ["UTA",95,"PG John Stockton 95","SG Donovan Mitchell 90","SF Andrei Kirilenko 85","PF Karl Malone 97","C Rudy Gobert 90"],
    ["WAS",91,"PG John Wall 91","SG Bradley Beal 90","SF Caron Butler 84","PF Antawn Jamison 86","C Wes Unseld 92"]
  ];

  const decade = season => { const y = parseInt(season.slice(0, 4), 10); return (y < 2000 ? String(y).slice(2, 3) + "0s" : y < 2010 ? "00s" : "10s"); };
  const out = [];
  CLASSIC.forEach(r => {
    const f = F[r[0]], yy = r[1].slice(-2);
    out.push({ id: r[0] + yy, name: `${r[1]} ${f.name}`, abbr: r[0], yr: "'" + yy, cat: "classic", era: decade(r[1]), conf: f.conf, c1: f.c1, c2: f.c2, ovr: r[2], starters: r.slice(3).map(P) });
  });
  ALLTIME.forEach(r => {
    const f = F[r[0]];
    out.push({ id: "A_" + r[0], name: `All-Time ${f.name}`, abbr: r[0], yr: "AT", cat: "allTime", conf: f.conf, c1: f.c1, c2: f.c2, ovr: r[1], starters: r.slice(2).map(P) });
  });
  window.EXTRA_TEAMS = out;
})();
