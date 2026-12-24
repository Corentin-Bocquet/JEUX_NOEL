-- Changer les choix efface l'image et l'explication : on les remet pour les trois questions durcies à la migration 18.
update jeux.quiz_questions set image = 'buche', explication = 'On la nourrit pendant des jours, puis les enfants la tapent en chantant pour qu''elle « fasse » les cadeaux sous sa couverture.' where id = 'V02';
update jeux.quiz_questions set image = 'lettre', explication = 'Par endroits, des soldats ennemis sont sortis des tranchées pour se saluer, chanter et échanger de petits cadeaux.' where id = 'V05';
update jeux.quiz_questions set image = 'aurore', explication = 'On y va en famille avant la nuit. La légende dit qu''ensuite, le sauna est réservé aux lutins et aux ancêtres.' where id = 'V11';
