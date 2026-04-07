/* ==========================================
   ARIA v2.0 – Vision Module
   Multimodal AI: See, analyze, and understand visual content
   ========================================== */

const VisionEngine = (() => {
  const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
  const CLAUDE_VISION_API = 'https://api.anthropic.com/v1/messages';

  let apiKey = localStorage.getItem('aria_api_key');
  let claudeApiKey = localStorage.getItem('claude_api_key');

  // ═══════════════════════════════════════════════════════════════════
  // IMAGE ANALYSIS
  // ═══════════════════════════════════════════════════════════════════

  /**
   * Analyze an image and describe its contents
   * Uses Claude's vision capabilities
   */
  async function analyzeImage(imageSource, question = '') {
    if (!claudeApiKey) {
      throw new Error('Claude API key not configured');
    }

    let imageData;

    // Handle different image sources
    if (typeof imageSource === 'string') {
      if (imageSource.startsWith('data:')) {
        // Data URL
        imageData = imageSource;
      } else if (imageSource.startsWith('http')) {
        // URL - fetch and convert to base64
        const response = await fetch(imageSource);
        const blob = await response.blob();
        imageData = await blobToBase64(blob);
      } else {
        // File path (browser: will fail, Electron: use IPC)
        throw new Error('File paths require Electron context');
      }
    } else if (imageSource instanceof Blob) {
      imageData = await blobToBase64(imageSource);
    }

    const prompt = question || 'Describe this image in detail. What do you see?';

    try {
      const response = await fetch(CLAUDE_VISION_API, {
        method: 'POST',
        headers: {
          'x-api-key': claudeApiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 1024,
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'image',
                  source: {
                    type: 'base64',
                    media_type: 'image/jpeg',
                    data: imageData.replace(/^data:image\/\w+;base64,/, ''),
                  },
                },
                {
                  type: 'text',
                  text: prompt,
                },
              ],
            },
          ],
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.statusText}`);
      }

      const data = await response.json();
      return {
        success: true,
        analysis: data.content[0].text,
        model: 'claude-3-5-sonnet',
      };
    } catch (error) {
      console.error('Vision analysis error:', error);
      throw error;
    }
  }

  /**
   * Analyze a screenshot and describe what's on the screen
   */
  async function analyzeScreenshot(question = '') {
    const prompt = question || `Analyze this screenshot. Please describe:
1. The active application/window
2. Main UI elements visible
3. Any text or important information
4. Overall purpose of what's displayed`;

    try {
      // Try to get screenshot if browser
      if (typeof takeScreenshot === 'function') {
        const screenshot = await takeScreenshot();
        return await analyzeImage(screenshot, prompt);
      }

      // For Electron, trigger IPC
      if (typeof window !== 'undefined' && window.electronAPI) {
        const screenshotData = await window.electronAPI.takeScreenshot();
        return await analyzeImage(screenshotData, prompt);
      }

      throw new Error('Screenshot function not available');
    } catch (error) {
      console.error('Screenshot analysis error:', error);
      throw error;
    }
  }

  /**
   * Extract text from image (OCR)
   * Uses Claude's vision or Tesseract.js
   */
  async function extractTextFromImage(imageSource) {
    const prompt = `Extract ALL text from this image. Format it exactly as it appears.
If there is no text, respond with: "No text found in this image."`;

    try {
      const result = await analyzeImage(imageSource, prompt);
      return {
        success: true,
        text: result.analysis,
        source: imageSource,
      };
    } catch (error) {
      console.error('OCR error:', error);
      throw error;
    }
  }

  /**
   * Detect objects in an image
   */
  async function detectObjects(imageSource) {
    const prompt = `Detect and identify all objects in this image. For each object, provide:
1. Object name
2. Location (approximate position)
3. Description
Format as JSON: {"objects": [{"name": "", "location": "", "description": ""}]}`;

    try {
      const result = await analyzeImage(imageSource, prompt);

      // Try to parse JSON response
      const jsonMatch = result.analysis.match(/\{[\s\S]*\}/);
      const data = jsonMatch ? JSON.parse(jsonMatch[0]) : { raw: result.analysis };

      return {
        success: true,
        objects: data.objects || [],
        raw: result.analysis,
      };
    } catch (error) {
      console.error('Object detection error:', error);
      throw error;
    }
  }

  /**
   * Answer questions about an image
   */
  async function askAboutImage(imageSource, questions) {
    // questions can be string or array
    const questionText = Array.isArray(questions) 
      ? questions.join('\n')
      : questions;

    try {
      const result = await analyzeImage(imageSource, questionText);
      return {
        success: true,
        questions,
        answers: result.analysis,
      };
    } catch (error) {
      console.error('Image Q&A error:', error);
      throw error;
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // COMPARISON & ANALYSIS
  // ═══════════════════════════════════════════════════════════════════

  /**
   * Compare two images
   */
  async function compareImages(image1, image2, aspect = '') {
    const prompt = aspect ? `Compare these two images in terms of: ${aspect}`
      : `Compare these two images. What are the differences and similarities?`;

    // Note: Claude can't process multiple images directly
    // Workaround: analyze them separately and compare descriptions
    try {
      const [analysis1, analysis2] = await Promise.all([
        analyzeImage(image1, 'Describe this image in detail'),
        analyzeImage(image2, 'Describe this image in detail'),
      ]);

      // Now synthesize comparison
      const comparisonPrompt = `
Image 1 description: ${analysis1.analysis}

Image 2 description: ${analysis2.analysis}

${prompt}`;

      return {
        success: true,
        comparison: comparisonPrompt,
        image1Analysis: analysis1.analysis,
        image2Analysis: analysis2.analysis,
      };
    } catch (error) {
      console.error('Image comparison error:', error);
      throw error;
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // UTILITIES
  // ═══════════════════════════════════════════════════════════════════

  async function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  function setClaudeKey(key) {
    claudeApiKey = key;
    localStorage.setItem('claude_api_key', key);
  }

  function getVisionCapabilities() {
    return {
      analyzeImage: 'Describe image contents',
      analyzeScreenshot: 'Analyze current screen',
      extractTextFromImage: 'OCR - extract text',
      detectObjects: 'Identify objects in image',
      askAboutImage: 'Ask questions about image',
      compareImages: 'Compare two images',
    };
  }

  // ═══════════════════════════════════════════════════════════════════
  // EXPORT
  // ═══════════════════════════════════════════════════════════════════

  return {
    analyzeImage,
    analyzeScreenshot,
    extractTextFromImage,
    detectObjects,
    askAboutImage,
    compareImages,
    setClaudeKey,
    getVisionCapabilities,
  };
})();

console.log('✅ Vision Engine Ready');
