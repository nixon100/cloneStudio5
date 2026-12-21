const fs = require('fs');
let content = fs.readFileSync('src/components/ProductPage.tsx', 'utf-8');

// Remove firebase imports
content = content.replace("import { db } from '../firebase';\n", "");
content = content.replace("import { collection, addDoc, serverTimestamp } from 'firebase/firestore';\n", "");

// Replace handleReviewSubmit
const newHandleReviewSubmit = `  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewAuthor || !reviewComment) return;

    setIsSubmittingReview(true);
    setTimeout(() => {
      // In a real app we would send this to the server
      setReviewAuthor('');
      setReviewRating(5);
      setReviewComment('');
      setShowReviewForm(false);
      setIsSubmittingReview(false);
      refreshProduct();
    }, 1000);
  };`;

// replace from `const handleReviewSubmit = async` to `setIsSubmittingReview(false);\n    }\n  };`
const regex = /const handleReviewSubmit = async.*?\};/s;
content = content.replace(regex, newHandleReviewSubmit);

fs.writeFileSync('src/components/ProductPage.tsx', content);
