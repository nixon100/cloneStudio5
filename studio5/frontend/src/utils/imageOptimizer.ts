const CLOUDFRONT_URL = "https://d2ea3whyu5m4yy.cloudfront.net";
const BUCKET_NAME = "nixon-mern-store-2026";

export const getOptimizedUrl = (imageUrl: string, width: number, height: number): string => {
  if (!imageUrl) return imageUrl;

  // We only want to optimize images that are in our S3 bucket.
  // Other URLs (Unsplash, local paths like /stickers/, data:image) should be returned as is.
  let imageKey = imageUrl;

  if (imageUrl.startsWith('data:')) {
    return imageUrl;
  }

  // Extract key from full S3/Cloudfront URLs if necessary
  try {
    const urlObj = new URL(imageUrl);
    
    // Check if the URL is from our AWS S3 bucket or CloudFront
    if (urlObj.hostname.includes('s3') && urlObj.hostname.includes(BUCKET_NAME)) {
      imageKey = urlObj.pathname.substring(1); // Remove leading slash
    } else if (urlObj.hostname.includes('cloudfront.net')) {
       // If it's already a CloudFront URL, let's see if it's already encoded. 
       // An encoded CloudFront URL won't have a file extension typically, and will be a long base64 string.
       // If it is just a plain file path from cloudfront (e.g. /uploads/image.jpg), we can extract the key.
       const path = urlObj.pathname.substring(1);
       if (!path.includes('.')) {
          // Likely already a base64 encoded optimized URL, return as is
          return imageUrl;
       }
       imageKey = path;
    } else if (imageUrl.startsWith('http')) {
      // It's an external URL (e.g., Unsplash). We cannot optimize it via our CloudFront 
      // (unless CloudFront is set up to fetch from external sources, which is unlikely).
      return imageUrl;
    } else if (imageUrl.startsWith('/')) {
      // Local path (e.g. /tshirt_template.png) - ignore
      return imageUrl;
    }
  } catch (e) {
    // If it's not a valid URL, assume it's just a key (e.g., "uploads/123.jpg")
    // or a relative path (handled above if it starts with /)
    if (imageUrl.startsWith('/')) return imageUrl;
  }

  // 1. Create the JSON Request Body that AWS expects
  const requestBody = {
    bucket: BUCKET_NAME,
    key: imageKey,
    edits: {
      resize: {
        width: width,
        height: height,
        fit: "inside"
      }
    }
  };

  // 2. Convert JSON to String and Encode it to Base64
  const encodedRequest = btoa(JSON.stringify(requestBody));

  // 3. Attach to CloudFront URL and return
  return `${CLOUDFRONT_URL}/${encodedRequest}`;
};
