-- La liste validée par l'hôte remplace toutes les questions, tous les mimes et toutes les missions.
-- Les secrets, les joueurs et les réglages ne bougent pas.
delete from jeux.questions where true;
insert into jeux.questions (id, type, texte, option_a, option_b, ordre) values
  ('P01', 'prefere', 'Tu préfères', 'Garder le cadeau parfait mais devoir le rendre dans 1 an', 'Garder un cadeau raté toute ta vie', 1),
  ('C01', 'capable', 'Qui est le plus susceptible de raconter une anecdote où il/elle a clairement tort, mais en version héroïque ?', null, null, 2),
  ('P02', 'prefere', 'Tu préfères', 'Ne plus jamais avoir le dernier mot', 'Ne plus jamais avoir la dernière part', 3),
  ('C02', 'capable', 'Qui est le plus susceptible de lancer un débat sensible juste pour voir l''ambiance monter ?', null, null, 4),
  ('P03', 'prefere', 'Tu préfères', 'Revivre tes 15 ans (avec les boutons)', 'Garder ton âge actuel pour toujours', 5),
  ('C03', 'capable', 'Qui est le plus susceptible de parler du vin comme un expert sans rien y connaître ?', null, null, 6),
  ('P04', 'prefere', 'Tu préfères', 'Ne plus jamais pouvoir chuchoter', 'Ne plus jamais pouvoir parler fort', 7),
  ('C04', 'capable', 'Qui est le plus susceptible de demander le code du Wi-Fi avant de dire bonjour ?', null, null, 8),
  ('P05', 'prefere', 'Tu préfères', 'Devenir célèbre pour une énorme gaffe', 'Réussir un exploit que personne ne croira', 9),
  ('C05', 'capable', 'Qui est le plus susceptible de dire au revoir à 22 h et d''être encore sur le pas de la porte à minuit ?', null, null, 10),
  ('P06', 'prefere', 'Tu préfères', 'Ne plus jamais avoir d''odorat', 'Ne plus jamais avoir de goût', 11),
  ('C06', 'capable', 'Qui est le plus susceptible de finir les verres des autres « pour ne pas gâcher » ?', null, null, 12),
  ('P07', 'prefere', 'Tu préfères', 'Pouvoir lire dans les pensées des gens', 'Pouvoir te téléporter où tu veux', 13),
  ('C07', 'capable', 'Qui est le plus susceptible d''inventer une règle pile au moment de perdre ?', null, null, 14),
  ('P08', 'prefere', 'Tu préfères', 'Avoir une bande-son de sitcom (rires enregistrés) qui se déclenche à chacune de tes chutes', 'Avoir un commentaire sportif en direct dans ta tête', 15),
  ('C08', 'capable', 'Qui est le plus susceptible de garder le papier cadeau « parce que ça peut resservir » ?', null, null, 16),
  ('P09', 'prefere', 'Tu préfères', 'Ne pouvoir te déplacer qu''en pas chassés', 'Ne pouvoir parler qu''en rimes pendant un mois', 17),
  ('C09', 'capable', 'Qui est le plus susceptible d''envoyer un message sur quelqu''un à cette même personne ?', null, null, 18),
  ('P10', 'prefere', 'Tu préfères', 'Ne plus jamais pouvoir mentir à voix haute', 'Ne plus jamais pouvoir garder un secret', 19),
  ('C10', 'capable', 'Qui est le plus susceptible de changer d''avis dès que quelqu''un d''autre prend le parti opposé ?', null, null, 20),
  ('P11', 'prefere', 'Tu préfères', 'Être invisible uniquement quand personne ne te regarde', 'Pouvoir voler mais à 10 cm du sol', 21),
  ('P12', 'prefere', 'Tu préfères', 'Ne plus jamais pouvoir entendre de musique', 'Ne plus jamais pouvoir voir de couleurs', 22);

delete from jeux.quiz_questions where true;
insert into jeux.quiz_questions (id, type, texte, options, bonne, ordre, image, explication) values
  ('V01', 'choix', 'Quelle chanson de Noël a donné lieu à la première diffusion musicale depuis l''espace (Gemini 6A, 1965) ?', array['Jingle Bells (Vive le vent)','Mon beau sapin','Douce nuit','Petit Papa Noël'], 0, 1, 'espace', 'En décembre 1965, deux astronautes annoncent un objet étrange, piloté par un homme en rouge. Puis ils sortent un harmonica et des grelots cachés à bord.'),
  ('V02', 'choix', 'En Catalogne, que fait-on à la bûche (Caga tió) pour obtenir ses cadeaux ?', array['On la frappe avec un bâton','On lui chante une berceuse','On la jette par la fenêtre','On l''embrasse'], 0, 2, 'buche', 'On la nourrit pendant des jours, puis les enfants la tapent en chantant pour qu''elle « fasse » les cadeaux sous sa couverture.'),
  ('V03', 'choix', 'Quel ordre de grandeur correspond au nombre de bulles dans une flûte de champagne ?', array['Environ un million','Une centaine','Un millier','Un milliard'], 0, 3, 'flute', 'Un physicien de Reims l''a calculé en 2014 : environ un million pour 10 cl. Avant lui, on parlait même de 15 millions.'),
  ('V04', 'choix', 'Quel titre de Noël détient le record du single le plus vendu au monde ?', array['White Christmas','Last Christmas','Petit Papa Noël','Jingle Bells'], 0, 4, 'disque', 'La version de Bing Crosby, sortie en 1942, est estimée à environ 50 millions d''exemplaires.'),
  ('V05', 'choix', 'Que s''est-il passé à Noël 1914 sur le front ?', array['Une trêve locale avec échanges et récits de foot','Un cessez-le-feu mondial signé par tous les rois','Une bataille de boules de neige de l''ONU','Un échange officiel de prisonniers'], 0, 5, 'lettre', 'Par endroits, des soldats ennemis sont sortis des tranchées pour se saluer, chanter et échanger de petits cadeaux.'),
  ('V06', 'choix', 'En Espagne, qui apporte les cadeaux le 6 janvier (Épiphanie) ?', array['Les Rois mages','Le Père Noël espagnol','Une cigogne','Les lutins de Madrid'], 0, 6, 'cadeau', 'Ils passent dans la nuit du 5 au 6 janvier, après de grands défilés où ils lancent des bonbons.'),
  ('V07', 'choix', 'De quelle ville italienne est originaire le panettone ?', array['Milan','Rome','Naples','Turin'], 0, 7, 'brioche', 'La légende parle de Toni, un apprenti qui aurait sauvé un dessert brûlé : le « pan de Toni ».'),
  ('V08', 'vraifaux', 'La pratique du gavage des oies est déjà attestée dans l''Égypte antique.', array['Vrai','Faux'], 0, 8, 'oie', 'Des scènes de gavage sont représentées dans des tombes égyptiennes vieilles de plus de 4 000 ans.'),
  ('V09', 'choix', 'Dans quelle région dit-on « Mele Kalikimaka » pour souhaiter Joyeux Noël ?', array['Hawaï','La Grèce','Le Sénégal','La Bretagne'], 0, 9, 'bulle', 'C''est « Merry Christmas » prononcé à la façon d''Hawaï, où la langue n''a ni R ni S.'),
  ('V10', 'vraifaux', 'Le mot « papillote » vient du fait qu''on enroulait à l''origine le chocolat dans du papier de soie pour protéger les papilles.', array['Vrai','Faux'], 1, 10, 'papillote', 'Rien à voir avec les papilles. La légende lyonnaise parle, elle, d''un confiseur nommé Papillot et de mots d''amour glissés autour des bonbons.'),
  ('V11', 'choix', 'En Finlande, à Noël, qu''est-ce qu''on fait traditionnellement en famille ?', array['Aller au sauna','Nager dans un lac gelé obligatoire','Tirer un feu d''artifice à midi','Échanger ses chaussures'], 0, 11, 'aurore', 'On y va en famille avant la nuit. La légende dit qu''ensuite, le sauna est réservé aux lutins et aux ancêtres.'),
  ('V12', 'vraifaux', 'Le houx est comestible cru en salade d''hiver.', array['Vrai','Faux'], 1, 12, 'houx', 'Ses baies et ses feuilles sont toxiques en cas d''ingestion.'),
  ('V13', 'choix', 'Dans quel pays le réveillon / début d''année se conclut-il souvent par un bain glacé collectif très célèbre ?', array['Les Pays-Bas','Le Portugal','L''Espagne','La Grèce'], 0, 13, 'calendrier', 'Le 1er janvier, des milliers de personnes courent ensemble dans la mer du Nord, surtout sur la plage de Scheveningen.');
update jeux.partie set gq_nombre = 13 where id = 1;

delete from jeux.mimes_tours where true;
delete from jeux.mimes where true;
insert into jeux.mimes (id, genre, texte) values
  (1, 'action', 'Utiliser un appareil à raclette'),
  (2, 'objet', 'Une bougie impossible à souffler'),
  (3, 'film', 'Titanic'),
  (4, 'film', 'Harry Potter'),
  (5, 'film', 'Rocky'),
  (6, 'action', 'Ouvrir un paquet et faire semblant d''être content'),
  (7, 'action', 'Boire un chocolat brûlant d''une traite'),
  (8, 'personnage', 'Faire le Père Noël qui descend d''un toit');

delete from jeux.missions where true;
insert into jeux.missions (id, texte) values
  (1, 'Faire raconter un rêve bizarre à ta cible'),
  (2, 'Faire faire un compte à rebours à voix haute à ta cible'),
  (3, 'Faire faire le bruit d''un animal à ta cible'),
  (4, 'Faire toucher ses chaussettes à ta cible'),
  (5, 'Faire porter un toast à ta cible en l''honneur d''une autre personne présente'),
  (6, 'Chuchoter « Noyeux Joël et beau néné » à l''oreille de ta cible'),
  (7, 'Faire accepter un bras de fer à ta cible'),
  (8, 'Présenter tes excuses à ta cible pour un truc totalement inventé'),
  (9, 'Faire parler ta cible pendant au moins 1 minute avec un accent ch''ti'),
  (10, 'Faire lever la main comme à l''école à ta cible pendant un débat avant de parler'),
  (11, 'Faire imiter à ta cible la façon de rire de quelqu''un à table'),
  (12, 'Faire épeler à l''envers un mot simple à ta cible'),
  (13, 'Faire raconter à ta cible sa pire honte en 10 secondes chrono'),
  (14, 'Faire vérifier à ta cible si elle a bien fermé sa voiture / sa porte'),
  (15, 'Faire lancer un débat absurde à ta cible (ex. : « la raclette est-elle un plat d''été ? »)'),
  (16, 'Faire trinquer ta cible avec un faux toast hyper solennel sur un détail ridicule (ex. : la serviette en papier)');
