# Deepgram Integration Configuration

## Quick Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Set Environment Variables

Create a `.env` file in your project root with:
```
DEEPGRAM_API_KEY=aa36c73a819e66795ec99d6a5efa1f28f0652243
DEEPGRAM_MODEL=nova-2
```

### 3. Initialize with Deepgram

In your main agent file (e.g., `agent.js` or `launcher.js`):

```javascript
const SpeechEngineV2 = require('./agents/speech/speech-engine-v2.js');

const speechEngine = new SpeechEngineV2({
  provider: 'deepgram',  // Use Deepgram instead of 'groq'
  deepgramApiKey: process.env.DEEPGRAM_API_KEY,
  deepgramModel: 'nova-2', // Options: nova-2, enhanced
  language: 'en-US',
  verbose: true
});

await speechEngine.initialize();
```

## Features

✅ **Real-time Streaming** - Low-latency audio processing via WebSocket
✅ **Voice Activity Detection** - Automatic speech detection
✅ **Interim Results** - Get transcription as it happens
✅ **Confidence Scoring** - Accuracy metrics for each transcription
✅ **Multiple Languages** - Support for 90+ languages
✅ **Smart Formatting** - Auto punctuation and number formatting
✅ **Profanity Filter** - Optional content filtering
✅ **Utterance Detection** - Automatic silence-based utterance segmentation

## File-Based Transcription

```javascript
const transcriptionEngine = speechEngine.transcription;

const result = await transcriptionEngine.deepgramTranscribe(audioData, 'en-US');
console.log('Transcript:', result.text);
console.log('Confidence:', result.confidence);
```

## Real-Time Streaming

```javascript
const {createClient} = require('@deepgram/sdk');

// Initialize a stream session
const streamSession = await transcriptionEngine.startDeepgramStream('session-1', {
  language: 'en-US',
  keywords: ['ARIA', 'command'],
  profanityFilter: true
});

// Send audio chunks
await transcriptionEngine.sendToDeepgramStream('session-1', audioBuffer);

// Get session results
const results = transcriptionEngine.deepgramEngine.getSessionResults('session-1');
console.log('Final transcript:', results.transcript);

// Close session
await transcriptionEngine.deepgramEngine.closeSession('session-1');
```

## Deepgram Models

| Model | Speed | Accuracy | Latency | Best For |
|-------|-------|----------|---------|----------|
| `nova-2` | Fast | High | Low | Real-time apps, voice commands |
| `enhanced` | Slower | Very High | Medium | Accuracy-critical tasks |

## API Key from Deepgram

1. Sign up at https://console.deepgram.com/
2. Create a new API key in the dashboard
3. Copy the key and set it as `DEEPGRAM_API_KEY`
4. Your API key: `aa36c73a819e66795ec99d6a5efa1f28f0652243`

## Switching Providers

### From Groq to Deepgram
```javascript
// Before (Groq)
provider: 'groq',
groqApiKey: '...'

// After (Deepgram)
provider: 'deepgram',
deepgramApiKey: '...'
```

### From OpenAI to Deepgram
```javascript
// Before (OpenAI)
provider: 'openai'

// After (Deepgram)
provider: 'deepgram',
deepgramApiKey: process.env.DEEPGRAM_API_KEY
```

## Error Handling

```javascript
try {
  const result = await transcriptionEngine.deepgramTranscribe(audioData, 'en-US');
} catch (error) {
  console.error('Transcription failed:', error.message);
  // Fallback to Groq or another provider
}
```

## Performance Tips

1. **Use nova-2** for real-time - fastest model with good accuracy
2. **Enable VAD** (Voice Activity Detection) - skips silence
3. **Set utterance_end_ms** to detect natural pause points
4. **Batch processing** - combine multiple short chunks to reduce API calls
5. **Monitor quotas** - Track API usage at https://console.deepgram.com/

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "DEEPGRAM_API_KEY is required" | Add API key to `.env` file |
| "Connection timeout" | Check internet connection, try `nova-2` model |
| "No transcription returned" | Ensure audio format is PCM 16kHz mono |
| "Poor accuracy" | Try `enhanced` model for better accuracy |

## Examples

See `agents/speech/SPEECH_EXAMPLES.js` for complete usage examples.
