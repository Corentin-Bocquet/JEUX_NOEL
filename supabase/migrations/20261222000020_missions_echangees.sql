-- Killer : six missions changées par l'hôte, une corrigée. Les sorties sont éteintes, pas supprimées.
update jeux.missions set actif = false where id in (2, 5, 9, 10, 14, 15);
update jeux.missions set texte = 'Faire toucher tes chaussettes à ta cible' where id = 4;
insert into jeux.missions (id, texte) values
  (17, 'Cueillir au moins 5 fleurs ou branches dans le jardin, en faire un bouquet, et le faire sentir à ta cible'),
  (18, 'Faire peur à ta cible : un cri est parfait, un sursaut suffit, un clignement d''œil ne compte pas'),
  (19, 'Lancer une opinion totalement provocante ou décalée, jusqu''à ce que ta cible s''étonne, s''offusque ou ironise à voix haute'),
  (20, 'Prendre ta cible en photo, puis lui montrer la photo en disant « Tu es à moi maintenant »'),
  (21, 'Faire sentir un vin ouvert à ta cible : « Il est bouchonné, non ? » Elle répond, et tu enchaînes : « Le vin, je ne sais pas, mais toi, t''es bien faisandé »'),
  (22, 'Faire chanter ta cible et chanter avec elle, devant des témoins');
