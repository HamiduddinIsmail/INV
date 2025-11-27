"use client";

import { useState, useEffect, useRef } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";
import { Alert } from "@/components/ui/alert";

interface Props {
  onResult: (value: string) => void;
}

export const QRCodeScanner = ({ onResult }: Props) => {
  const [error, setError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hasScannedRef = useRef(false);
  const containerIdRef = useRef(`qr-scanner-${Math.random().toString(36).substring(7)}`);
  const observerRef = useRef<MutationObserver | null>(null);
  const onResultRef = useRef(onResult);

  // Keep onResult ref up to date
  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  // Function to play beep sound on successful scan
  const playBeepSound = () => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      // Configure beep sound (800Hz frequency, 0.15 seconds duration)
      oscillator.frequency.value = 800;
      oscillator.type = "sine";

      // Set volume envelope (fade in/out for smoother sound)
      gainNode.gain.setValueAtTime(0, audioContext.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.3, audioContext.currentTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.15);
    } catch (error) {
      // Silently fail if audio context is not available (e.g., user hasn't interacted with page)
      console.debug("Could not play beep sound:", error);
    }
  };

  // Inject styles to improve text visibility
  useEffect(() => {
    const styleId = "qr-scanner-global-styles";
    if (document.getElementById(styleId)) {
      return;
    }

    const style = document.createElement("style");
    style.id = styleId;
    style.textContent = `
      /* Improve visibility of html5-qrcode library text elements */
      [id^="qr-reader"] button,
      [id^="qr-reader"] a,
      .html5-qrcode-element button,
      .html5-qrcode-element a {
        color: #1e293b !important;
        font-weight: 500 !important;
        text-decoration: none !important;
        opacity: 1 !important;
        font-size: 14px !important;
        background-color: transparent !important;
      }
      [id^="qr-reader"] button:hover,
      [id^="qr-reader"] a:hover,
      .html5-qrcode-element button:hover,
      .html5-qrcode-element a:hover {
        color: #0f172a !important;
        text-decoration: underline !important;
      }
      /* Make the scanner container text more visible */
      [id^="qr-reader"] span,
      [id^="qr-reader"] div,
      .html5-qrcode-element span,
      .html5-qrcode-element div {
        color: #334155 !important;
      }
    `;
    document.head.appendChild(style);

    return () => {
      const existingStyle = document.getElementById(styleId);
      if (existingStyle) {
        existingStyle.remove();
      }
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    // If scanner already exists, clear it first
    if (scannerRef.current) {
      scannerRef.current.clear().catch(() => {
        // Ignore cleanup errors
      });
      scannerRef.current = null;
    }

    // Clear observer if exists
    if (observerRef.current) {
      observerRef.current.disconnect();
      observerRef.current = null;
    }

    setIsScanning(true);
    hasScannedRef.current = false;

    // Clear any existing content in the container and set ID
    container.innerHTML = "";
    container.id = containerIdRef.current;

    // Function to initialize the scanner
    const initializeScanner = () => {
      const currentContainer = containerRef.current;
      if (!currentContainer || currentContainer.id !== containerIdRef.current) {
        console.warn("Container not available or ID mismatch");
        setIsScanning(false);
        return;
      }

      // Check if container is visible
      const rect = currentContainer.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        console.warn("Container not visible, retrying...");
        // Retry after a short delay
        setTimeout(() => {
          if (containerRef.current && containerRef.current.id === containerIdRef.current) {
            initializeScanner();
          }
        }, 200);
        return;
      }

      try {
        console.log("Initializing scanner with container ID:", containerIdRef.current);
        console.log("Container dimensions:", {
          width: currentContainer.offsetWidth,
          height: currentContainer.offsetHeight,
          rect: currentContainer.getBoundingClientRect()
        });
        
        // Ensure container has minimum dimensions
        if (currentContainer.offsetWidth === 0 || currentContainer.offsetHeight === 0) {
          currentContainer.style.minHeight = '300px';
          currentContainer.style.width = '100%';
        }
        
        // Create scanner instance
        const scanner = new Html5QrcodeScanner(
          containerIdRef.current,
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1.0,
            supportedScanTypes: [0, 1], // Support both QR codes and barcodes
            rememberLastUsedCamera: true,
          },
          true, // verbose - enable to see more logs
        );

        scannerRef.current = scanner;
        console.log("Scanner instance created");

        // Apply styles to scanner elements after render
        const applyStyles = () => {
          if (!containerRef.current) return;
          
          const buttons = containerRef.current.querySelectorAll("button, a");
          buttons.forEach((el) => {
            (el as HTMLElement).style.color = "#1e293b";
            (el as HTMLElement).style.fontWeight = "500";
            (el as HTMLElement).style.opacity = "1";
            (el as HTMLElement).style.fontSize = "14px";
            (el as HTMLElement).style.textDecoration = "none";
          });
        };

        // Render scanner with callbacks
        scanner.render(
          (decodedText: string) => {
            // Prevent duplicate scans
            if (hasScannedRef.current) {
              return;
            }

            hasScannedRef.current = true;
            const trimmedText = decodedText.trim();

            if (trimmedText) {
              // Play beep sound on successful scan
              playBeepSound();
              onResultRef.current(trimmedText);
              setError(null);

              // Stop scanning after successful scan
              if (scannerRef.current) {
                scannerRef.current.clear().catch(() => {
                  // Ignore cleanup errors
                });
                scannerRef.current = null;
              }
              setIsScanning(false);

              // Reset after delay to allow another scan
              setTimeout(() => {
                hasScannedRef.current = false;
              }, 2000);
            }
          },
          (errorMessage: string) => {
            // Ignore common "not found" errors (just means no code detected yet)
            if (
              !errorMessage.includes("NotFoundException") &&
              !errorMessage.includes("No QR code found") &&
              !errorMessage.includes("No MultiFormat Readers")
            ) {
              setError(errorMessage);
            }
          },
        );

        // Apply styles after a short delay to ensure DOM is ready
        setTimeout(() => {
          applyStyles();
          
          // Try to find and click the "Start Scanning" button automatically
          const allButtons = Array.from(currentContainer.querySelectorAll('button')) as HTMLButtonElement[];
          const startButton = allButtons.find(btn => {
            const text = btn.textContent?.toLowerCase() || '';
            const id = btn.id.toLowerCase();
            return id.includes('start') || id.includes('scan') || 
                   text.includes('start') || text.includes('scan') ||
                   id.includes('html5-qrcode-button-camera');
          });
          
          if (startButton) {
            console.log("Found start button:", { text: startButton.textContent, id: startButton.id });
            // Wait a bit more before clicking to ensure everything is ready
            setTimeout(() => {
              startButton.click();
              console.log("Clicked start button");
            }, 300);
          } else {
            console.log("Start button not found, user may need to click manually");
            // Log all buttons for debugging
            console.log("All buttons found:", allButtons.map(btn => ({
              text: btn.textContent,
              id: btn.id,
              className: btn.className
            })));
          }
        }, 500);
        
        // Use MutationObserver to apply styles when new elements are added
        const observer = new MutationObserver((mutations) => {
          applyStyles();
          
          // Check if start button appeared
          const allButtons = Array.from(currentContainer.querySelectorAll('button')) as HTMLButtonElement[];
          const startButton = allButtons.find(btn => {
            const text = btn.textContent?.toLowerCase() || '';
            const id = btn.id.toLowerCase();
            return (id.includes('start') || id.includes('scan') || 
                    text.includes('start') || text.includes('scan') ||
                    id.includes('html5-qrcode-button-camera')) && 
                   !btn.dataset.autoClicked;
          });
          
          if (startButton) {
            console.log("Start button appeared in DOM, attempting to click");
            startButton.dataset.autoClicked = 'true';
            setTimeout(() => {
              startButton.click();
            }, 100);
          }
        });
        
        if (currentContainer) {
          observer.observe(currentContainer, {
            childList: true,
            subtree: true,
            attributes: true,
          });
        }

        // Store observer for cleanup
        observerRef.current = observer;
        console.log("Scanner rendered successfully");
      } catch (error) {
        console.error("Error initializing scanner:", error);
        setError(`Failed to initialize camera scanner: ${error instanceof Error ? error.message : String(error)}`);
        setIsScanning(false);
      }
    };

    // Wait a bit longer to ensure DOM is fully ready and container is visible
    const timeoutId = setTimeout(() => {
      initializeScanner();
    }, 300);

    // Cleanup function
    return () => {
      clearTimeout(timeoutId);
      if (observerRef.current) {
        observerRef.current.disconnect();
        observerRef.current = null;
      }
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {
          // Ignore cleanup errors
        });
        scannerRef.current = null;
      }
      if (containerRef.current) {
        containerRef.current.innerHTML = "";
      }
      setIsScanning(false);
    };
  }, []); // Empty dependency array - only run once on mount

  return (
    <div className="space-y-4">
      <div
        ref={containerRef}
        className="overflow-hidden rounded-xl border border-slate-200 min-h-[300px] w-full bg-slate-50"
        style={{ minHeight: '300px' }}
      />
      {error && <Alert variant="warning">{error}</Alert>}
      {!isScanning && (
        <p className="text-xs text-slate-500">
          Scanner ready. Point camera at QR code or barcode.
        </p>
      )}
    </div>
  );
};


