import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import addCircleIcon from './assets/icons/add-circle.svg';
import arrowUpIcon from './assets/icons/arrow-up.svg';
import chevronIcon from './assets/icons/chevron.svg';
import copyIcon from './assets/icons/copy.svg';
import githubIcon from './assets/icons/github.svg';
import modelLogoIcon from './assets/icons/model-logo.svg';
import restartIcon from './assets/icons/restart.svg';
import trashIcon from './assets/icons/trash.svg';
import { renderIsometricSvg, renderStickerSvg } from './lib/isoicon';
import {
  GeneratedIcon,
  generateIsometricIcon,
  MODEL_OPTIONS,
  ModelOption,
  ReferenceImage,
} from './lib/llm';
import { SKILL_MARKDOWN } from './lib/skillContent';

type ExportFormat = 'SVG' | 'PNG 512px' | 'Sticker';

const GITHUB_URL = 'https://github.com/yassardaffa1427-ai/isometric-icon-skills';
const STORAGE_API_KEY = 'iso_maker_api_key';
const STORAGE_MODEL_ID = 'iso_maker_model_id';

function buildSuggestionPrompt(fileName: string): string {
  const base = fileName
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b(img|image|screenshot|photo|whatsapp|dsc|pxl)\b/gi, '')
    .replace(/\d{3,}/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (base.length >= 3) {
    return `Create a minimalist isometric line-art icon of "${base}" based on this reference image.`;
  }
  return 'Create a minimalist isometric line-art icon inspired by this reference image, preserving its main subject and composition.';
}

export default function App() {
  const [apiKeyInput, setApiKeyInput] = useState(() => {
    return localStorage.getItem(STORAGE_API_KEY) || '';
  });
  const [savedApiKey, setSavedApiKey] = useState(() => {
    return localStorage.getItem(STORAGE_API_KEY) || '';
  });
  const [saveFeedback, setSaveFeedback] = useState(false);
  const [skillsCopied, setSkillsCopied] = useState(false);

  const [selectedModel, setSelectedModel] = useState<ModelOption>(() => {
    const savedId = localStorage.getItem(STORAGE_MODEL_ID);
    return MODEL_OPTIONS.find((m) => m.id === savedId) || MODEL_OPTIONS[0];
  });
  const [modelMenuOpen, setModelMenuOpen] = useState(false);

  const [prompt, setPrompt] = useState('');
  const [lastPrompt, setLastPrompt] = useState('');
  const [referenceImage, setReferenceImage] = useState<ReferenceImage | null>(
    null
  );
  const [lastReference, setLastReference] = useState<ReferenceImage | null>(
    null
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [icon, setIcon] = useState<GeneratedIcon | null>(null);
  const [size, setSize] = useState<number>(64);
  const [padding, setPadding] = useState<number>(4);
  const [strokeColor, setStrokeColor] = useState<string>('#6B6B70');
  const [bgColor, setBgColor] = useState<string>('#FFFFFF');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('SVG');
  const [exportCopied, setExportCopied] = useState(false);

  const modelMenuRef = useRef<HTMLDivElement>(null);
  const promptInputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (
        modelMenuRef.current &&
        !modelMenuRef.current.contains(e.target as Node)
      ) {
        setModelMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModelMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Smooth ongoing progress bar while waiting for the API response
  useEffect(() => {
    if (!isGenerating) return;
    setProgress(8);
    const interval = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 98) return prev;
        const step = prev < 45 ? 5 : prev < 80 ? 2 : 1;
        return Math.min(98, prev + step);
      });
    }, 550);
    return () => window.clearInterval(interval);
  }, [isGenerating]);

  const exportSvg = useMemo(() => {
    if (!icon) return '';
    return renderIsometricSvg(icon.objects, {
      size,
      padding,
      stroke: strokeColor,
      bg: bgColor,
      strokeWidth: 1,
    });
  }, [icon, size, padding, strokeColor, bgColor]);

  const previewSvg = useMemo(() => {
    if (!icon) return '';
    const previewSize = 128;
    const scaledPad = size > 0 ? (padding / size) * previewSize : 8;
    return renderIsometricSvg(icon.objects, {
      size: previewSize,
      padding: scaledPad,
      stroke: strokeColor,
      bg: bgColor,
      strokeWidth: 1.4,
    });
  }, [icon, size, padding, strokeColor, bgColor]);

  const handleSaveApiKey = () => {
    const trimmed = apiKeyInput.trim();
    localStorage.setItem(STORAGE_API_KEY, trimmed);
    setSavedApiKey(trimmed);
    setError(null);
    setSaveFeedback(true);
    window.setTimeout(() => setSaveFeedback(false), 1600);
  };

  const handleCopySkills = async () => {
    try {
      await navigator.clipboard.writeText(SKILL_MARKDOWN);
      setSkillsCopied(true);
      window.setTimeout(() => setSkillsCopied(false), 1800);
    } catch {
      setError('Failed to copy skill to clipboard.');
    }
  };

  const handleSelectModel = (model: ModelOption) => {
    setSelectedModel(model);
    localStorage.setItem(STORAGE_MODEL_ID, model.id);
    setModelMenuOpen(false);
  };

  const handleAddReferenceClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file as reference.');
      return;
    }

    const MAX_REF_BYTES = 5 * 1024 * 1024;
    if (file.size > MAX_REF_BYTES) {
      setError('Reference image must be 5 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) return;
      const base64 = dataUrl.slice(commaIdx + 1);
      setReferenceImage({
        base64,
        mimeType: file.type || 'image/png',
        name: file.name,
        previewUrl: dataUrl,
      });
      setError(null);
      setPrompt((prev) =>
        prev.trim() ? prev : buildSuggestionPrompt(file.name)
      );
      promptInputRef.current?.focus();
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveReference = () => {
    setReferenceImage(null);
  };

  const runGeneration = async (
    textPrompt: string,
    previous: GeneratedIcon | null,
    refImg: ReferenceImage | null
  ) => {
    const activeKey = (savedApiKey || apiKeyInput).trim();
    if (!activeKey) {
      setError('Add and save your API key first.');
      return;
    }
    if (!textPrompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setError(null);

    try {
      const result = await generateIsometricIcon({
        prompt: textPrompt.trim(),
        apiKey: activeKey,
        model: selectedModel,
        previousIcon: previous,
        referenceImage: refImg,
      });
      setProgress(100);
      await new Promise((r) => window.setTimeout(r, 180));
      setIcon(result);
      setLastPrompt(textPrompt.trim());
      setLastReference(refImg);
      setPrompt('');
      setReferenceImage(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to generate isometric icon.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = () => {
    runGeneration(prompt, icon, referenceImage);
  };

  const handleRestart = () => {
    if (!lastPrompt || isGenerating) return;
    runGeneration(lastPrompt, null, lastReference);
  };

  const handleClearResult = () => {
    setIcon(null);
    setPrompt('');
    setLastPrompt('');
    setReferenceImage(null);
    setLastReference(null);
    setError(null);
    promptInputRef.current?.focus();
  };

  const handleCopyExport = async () => {
    if (!icon || !exportSvg) return;

    try {
      if (exportFormat === 'SVG') {
        await navigator.clipboard.writeText(exportSvg);
      } else if (exportFormat === 'PNG 512px') {
        const pngSvg = renderIsometricSvg(icon.objects, {
          size: 512,
          padding: size > 0 ? Math.round((padding / size) * 512) : 32,
          stroke: strokeColor,
          bg: bgColor,
          strokeWidth: Math.max(4, Math.round(512 / Math.max(size, 24))),
        });
        const pngBlob = await renderSvgToPngBlob(pngSvg, 512);
        await copyOrDownloadPng(
          pngBlob,
          `${icon.name.toLowerCase().replace(/\s+/g, '-')}-512px.png`
        );
      } else if (exportFormat === 'Sticker') {
        const stickerSvg = renderStickerSvg(icon.objects, {
          size: 512,
          padding,
          stroke: strokeColor,
          bg: bgColor,
        });
        const stickerBlob = await renderSvgToPngBlob(stickerSvg, 512);
        await copyOrDownloadPng(
          stickerBlob,
          `${icon.name.toLowerCase().replace(/\s+/g, '-')}-sticker.png`
        );
      }
      setExportCopied(true);
      window.setTimeout(() => setExportCopied(false), 1600);
    } catch {
      setError('Failed to copy output.');
    }
  };

  const renderCopyAsBlock = (className: string) => (
    <div className={`copy-as-group ${className}`}>
      <span className="param-label">Copy as</span>
      <div className="copy-as-row">
        <div className="select-wrap">
          <select
            className="format-select"
            value={exportFormat}
            onChange={(e) => setExportFormat(e.target.value as ExportFormat)}
            aria-label="Copy as format"
          >
            <option value="SVG">SVG</option>
            <option value="PNG 512px">PNG 512px</option>
            <option value="Sticker">Sticker</option>
          </select>
          <img
            src={chevronIcon}
            alt=""
            className="select-chevron"
            aria-hidden="true"
          />
        </div>
        <button
          type="button"
          className="icon-btn copy-icon-btn"
          onClick={handleCopyExport}
          title={`Copy as ${exportFormat}`}
          aria-label={`Copy as ${exportFormat}`}
        >
          {exportCopied ? (
            <span className="copy-check">✓</span>
          ) : (
            <img src={copyIcon} alt="Copy" width={19} height={19} />
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div className="bg-hills" aria-hidden="true" />
      <main className="page">
      <section className="top-section">
        <div className="hero-group">
          <div className="title-group">
            <h1 className="title">Isometric icon maker</h1>
            <p className="subtitle">
              Create, customize, and export isometric vector icons with a single
              prompt.
            </p>
          </div>

          <div className="cta-row">
            <button
              type="button"
              className="copy-skills-btn"
              onClick={handleCopySkills}
            >
              {skillsCopied ? 'Copied!' : 'Copy Skills'}
            </button>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="github-link"
              aria-label="GitHub repository"
              title="Open GitHub repository"
            >
              <img src={githubIcon} alt="GitHub" width={24} height={24} />
            </a>
          </div>
        </div>

        <div className="apikey-section">
          <label htmlFor="api-key-input" className="apikey-label">
            add your agent API key here
          </label>
          <div className="apikey-row">
            <input
              id="api-key-input"
              type="password"
              className="apikey-input"
              placeholder="..."
              value={apiKeyInput}
              onChange={(e) => {
                setApiKeyInput(e.target.value);
                if (error) setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveApiKey();
              }}
              autoComplete="off"
              spellCheck={false}
            />
            <button
              type="button"
              className="save-btn"
              onClick={handleSaveApiKey}
            >
              {saveFeedback ? 'Saved' : 'Save'}
            </button>
          </div>
        </div>
      </section>

      <section className="card-wrapper">
        <div className={`card ${isGenerating ? 'card-loading' : ''}`}>
          {isGenerating ? (
            <div className="loading-section" role="status" aria-live="polite">
              <span className="loading-label">On going - {progress}%</span>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : (
            icon && (
              <div className="result-section">
                <div className="result-top">
                  <div className="preview-box">
                    <div
                      className="preview-svg"
                      dangerouslySetInnerHTML={{ __html: previewSvg }}
                    />
                  </div>

                  <div className="controls-col">
                    <div className="controls-top">
                      <div className="icon-header">
                        <span className="icon-title">{icon.name}</span>
                        <div className="icon-header-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={handleRestart}
                            disabled={!lastPrompt}
                            title="Regenerate icon"
                            aria-label="Regenerate icon"
                          >
                            <img
                              src={restartIcon}
                              alt="Restart"
                              width={19}
                              height={19}
                            />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={handleClearResult}
                            title="Start over"
                            aria-label="Start over"
                          >
                            <img
                              src={trashIcon}
                              alt="Clear"
                              width={19}
                              height={19}
                            />
                          </button>
                        </div>
                      </div>

                      <div className="params-row">
                        <div className="param-group">
                          <label htmlFor="size-input" className="param-label">
                            Size
                          </label>
                          <div className="number-pill">
                            <input
                              id="size-input"
                              type="number"
                              min={12}
                              max={512}
                              className="number-input"
                              value={size}
                              onChange={(e) =>
                                setSize(
                                  Math.max(12, Number(e.target.value) || 24)
                                )
                              }
                            />
                            <span className="number-unit">px</span>
                          </div>
                        </div>

                        <div className="param-group">
                          <label
                            htmlFor="padding-input"
                            className="param-label"
                          >
                            padding
                          </label>
                          <div className="number-pill">
                            <input
                              id="padding-input"
                              type="number"
                              min={0}
                              max={128}
                              className="number-input"
                              value={padding}
                              onChange={(e) =>
                                setPadding(
                                  Math.max(0, Number(e.target.value) || 0)
                                )
                              }
                            />
                            <span className="number-unit">px</span>
                          </div>
                        </div>

                        <div className="param-group">
                          <span className="param-label">Color</span>
                          <div className="color-swatches">
                            <label
                              className="swatch"
                              style={{ backgroundColor: strokeColor }}
                              title="Stroke color"
                            >
                              <input
                                type="color"
                                value={strokeColor}
                                onChange={(e) => setStrokeColor(e.target.value)}
                                aria-label="Stroke color"
                              />
                            </label>
                            <label
                              className="swatch"
                              style={{ backgroundColor: bgColor }}
                              title="Fill color"
                            >
                              <input
                                type="color"
                                value={bgColor}
                                onChange={(e) => setBgColor(e.target.value)}
                                aria-label="Fill color"
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>

                    {renderCopyAsBlock('copy-as-desktop')}
                  </div>
                </div>

                {renderCopyAsBlock('copy-as-mobile')}
              </div>
            )
          )}

          <div className="prompt-box">
            <div className="prompt-input-area">
              {referenceImage && (
                <div className="ref-chip">
                  <img
                    src={referenceImage.previewUrl}
                    alt={referenceImage.name}
                    className="ref-thumb"
                  />
                  <span className="ref-name">{referenceImage.name}</span>
                  <button
                    type="button"
                    className="ref-remove"
                    onClick={handleRemoveReference}
                    aria-label="Remove reference image"
                  >
                    ×
                  </button>
                </div>
              )}

              <textarea
                ref={promptInputRef}
                className="prompt-textarea"
                placeholder="Ask anything.."
                aria-label="Prompt input"
                value={prompt}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  if (error) setError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                disabled={isGenerating}
              />
              {error && <div className="error-line">{error}</div>}
            </div>

            <div className="prompt-toolbar">
              <div className="toolbar-left">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden-file-input"
                  onChange={handleFileChange}
                />
                <button
                  type="button"
                  className="toolbar-icon-btn"
                  onClick={handleAddReferenceClick}
                  disabled={isGenerating}
                  title="Add reference image"
                  aria-label="Add reference image"
                >
                  <img
                    src={addCircleIcon}
                    alt="Add reference"
                    width={27}
                    height={27}
                  />
                </button>

                <div className="model-selector" ref={modelMenuRef}>
                  <button
                    type="button"
                    className="model-pill"
                    onClick={() => setModelMenuOpen((prev) => !prev)}
                    aria-expanded={modelMenuOpen}
                    aria-haspopup="listbox"
                  >
                    <span className="model-pill-left">
                      <img
                        src={modelLogoIcon}
                        alt=""
                        className="model-logo"
                        aria-hidden="true"
                      />
                      <span className="model-name">{selectedModel.label}</span>
                    </span>
                    <img
                      src={chevronIcon}
                      alt=""
                      className="model-chevron"
                      aria-hidden="true"
                    />
                  </button>

                  {modelMenuOpen && (
                    <div className="model-menu" role="listbox">
                      {MODEL_OPTIONS.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          role="option"
                          aria-selected={m.id === selectedModel.id}
                          className={`model-menu-item ${
                            m.id === selectedModel.id ? 'active' : ''
                          }`}
                          onClick={() => handleSelectModel(m)}
                        >
                          <span>{m.label}</span>
                          <span className="provider-tag">{m.provider}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                className="toolbar-icon-btn"
                onClick={handleSubmit}
                disabled={isGenerating || !prompt.trim()}
                title={isGenerating ? 'Generating...' : 'Generate icon'}
                aria-label="Generate icon"
              >
                <img src={arrowUpIcon} alt="Send" width={27} height={27} />
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
    </>
  );
}

async function copyOrDownloadPng(blob: Blob, filename: string): Promise<void> {
  try {
    if (navigator.clipboard && 'ClipboardItem' in window) {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      return;
    }
  } catch {
    // Fall back to direct PNG download if clipboard image write is blocked
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function renderSvgToPngBlob(svg: string, dimension: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = dimension;
      canvas.height = dimension;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, dimension, dimension);
      URL.revokeObjectURL(url);
      canvas.toBlob((out) => {
        if (out) resolve(out);
        else reject(new Error('Failed to export PNG'));
      }, 'image/png');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load SVG for PNG export'));
    };
    img.src = url;
  });
}
