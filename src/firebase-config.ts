// הגדרות החיבור למסד הנתונים בענן (Firebase).
// ערכים אלה ציבוריים מטבעם; ההגנה על הנתונים נעשית בכללי האבטחה (firestore.rules),
// שמאפשרים לכל משתמש לקרוא ולכתוב רק את הנתונים שלו.
import type { FirebaseOptions } from 'firebase/app';

export const firebaseConfig: FirebaseOptions | null = {
  apiKey: 'AIzaSyA2PYQJyWGa8eSDcQBmKmq96V4s7ncgk5Q',
  // כתובת ההתחברות זהה לכתובת האפליקציה – כך ההתחברות עובדת גם בדפדפנים שחוסמים אחסון בין אתרים (Safari, iPhone)
  authDomain: 'hashas-sheli-5836.web.app',
  projectId: 'hashas-sheli-5836',
  storageBucket: 'hashas-sheli-5836.firebasestorage.app',
  messagingSenderId: '298748317993',
  appId: '1:298748317993:web:2e72b9276ff65cd3d36738',
};

/** הכתובת הראשית של האפליקציה */
export const MAIN_URL = 'https://hashas-sheli-5836.web.app/';
