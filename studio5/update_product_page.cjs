const fs = require('fs');
let content = fs.readFileSync('src/components/ProductPage.tsx', 'utf-8');

content = content.replace("import { db } from '../firebase';\n", "");
content = content.replace("import { collection, addDoc, serverTimestamp } from 'firebase/firestore';\n", "");

const newHandleReviewSubmit = `  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewAuthor || !reviewComment) return;

    setIsSubmittingReview(true);
    setTimeout(() => {
      setReviewAuthor('');
      setReviewRating(5);
      setReviewComment('');
      setShowReviewForm(false);
      setIsSubmittingReview(false);
      refreshProduct();
    }, 1000);
  };`;

const regex = /const handleReviewSubmit = async.*?\};\n/s;
content = content.replace(regex, newHandleReviewSubmit + "\n");

fs.writeFileSync('src/components/ProductPage.tsx', content);
