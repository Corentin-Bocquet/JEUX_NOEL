-- Des noms de couleurs écrits sur des tuiles d'une autre couleur : trop facile de se tromper.
update jeux.quiz_questions
   set texte = 'Comment s''appelle le renne au nez rouge ?', options = array['Rodolphe','Tornade','Éclair','Cupidon'], bonne = 0
 where id = 'K01';
