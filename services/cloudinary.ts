const CLOUDINARY_CONFIG = {
  cloudName: "dpe74ejhl",
  uploadPreset: "student_lms"
};

export const uploadImageToCloudinary = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_CONFIG.uploadPreset);

  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CONFIG.cloudName}/image/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );

    if (!response.ok) {
      let errorData = {};
      try {
        const text = await response.text();
        if (text) {
            errorData = JSON.parse(text);
        }
      } catch (e) {
        // Ignore JSON parse error on error response
      }
      
      const anyErrorData = errorData as any;

      // Improved error message for common preset issues
      if (anyErrorData.error?.message?.includes("preset")) {
          throw new Error(`Cloudinary Configuration Error: The upload preset '${CLOUDINARY_CONFIG.uploadPreset}' was not found. Please go to Cloudinary Settings > Upload > Upload presets, create a new preset named '${CLOUDINARY_CONFIG.uploadPreset}', and ensure the Signing Mode is set to 'Unsigned'.`);
      }
      throw new Error(anyErrorData.error?.message || `Upload failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.secure_url;
  } catch (error: any) {
    console.error('Error uploading to Cloudinary:', error);
    throw new Error(error.message || 'Image upload failed. Please check your network or configuration.');
  }
};