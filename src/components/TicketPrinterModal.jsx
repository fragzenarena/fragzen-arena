import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { CheckCircle2, Printer, ArrowRight, ShieldCheck, Share2, FileDown } from 'lucide-react';

export default function TicketPrinterModal({ booking, onClose }) {
  const [stage, setStage] = useState('printing'); // 'printing' | 'ready'
  const [pdfBusy, setPdfBusy] = useState(false);
  const ticketRef = useRef(null);

  useEffect(() => {
    if (!booking) return;
    setStage('printing');
    const t = setTimeout(() => setStage('ready'), 2100);
    return () => clearTimeout(t);
  }, [booking]);

  if (!booking) return null;

  const generatePdf = async () => {
    const el = ticketRef.current;
    if (!el) return null;
    const noPrintEls = el.querySelectorAll('.no-print');
    noPrintEls.forEach((n) => {
      n.style.display = 'none';
    });

    try {
      const canvas = await html2canvas(el, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [105, Math.max(148, Math.round((canvas.height / canvas.width) * 105) + 12)],
      });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 4, pdfWidth, pdfHeight);
      return pdf;
    } finally {
      noPrintEls.forEach((n) => {
        n.style.display = '';
      });
    }
  };

  const handleDownloadPdf = async () => {
    setPdfBusy(true);
    try {
      const pdf = await generatePdf();
      if (pdf) {
        pdf.save(`Fragzen-Pass-${booking.bookingCode}.pdf`);
      }
    } finally {
      setPdfBusy(false);
    }
  };

  const handleSharePdf = async () => {
    setPdfBusy(true);
    try {
      const pdf = await generatePdf();
      if (!pdf) return;
      const blob = pdf.output('blob');
      const file = new File([blob], `Fragzen-Pass-${booking.bookingCode}.pdf`, {
        type: 'application/pdf',
      });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Fragzen Arena Pass — ${booking.bookingCode}`,
          text: `Squad ${booking.squadName} Official Pass (${booking.bookingCode})`,
          files: [file],
        });
      } else {
        pdf.save(`Fragzen-Pass-${booking.bookingCode}.pdf`);
      }
    } catch {
      // user cancelled share sheet
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 140,
          background: 'rgba(3, 3, 5, 0.94)',
          backdropFilter: 'blur(14px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16,
          overflowY: 'auto',
        }}
      >
        <div style={{ width: '100%', maxWidth: 440, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {/* Heavy Industrial Ticket Dispenser Machine (Hidden on Print) */}
          <motion.div
            className="no-print"
            animate={
              stage === 'printing'
                ? { x: [-1.5, 1.5, -1, 1, 0], y: [0, -1, 1, 0] }
                : { x: 0, y: 0 }
            }
            transition={
              stage === 'printing'
                ? { repeat: Infinity, duration: 0.18 }
                : { duration: 0.2 }
            }
            style={{
              width: '100%',
              background: 'linear-gradient(180deg, #272935 0%, #12141c 55%, #0a0b10 100%)',
              borderRadius: '20px 20px 10px 10px',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              padding: '20px 22px 16px',
              boxShadow: '0 28px 70px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.18)',
              position: 'relative',
              zIndex: 4,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <motion.div
                  animate={{ opacity: [1, 0.25, 1] }}
                  transition={{ repeat: Infinity, duration: stage === 'printing' ? 0.35 : 1.4 }}
                  style={{
                    width: 11,
                    height: 11,
                    borderRadius: '50%',
                    background: '#22c55e',
                    boxShadow: '0 0 14px #22c55e',
                  }}
                />
                <span className="font-display" style={{ fontSize: 12, fontWeight: 800, color: '#22c55e', letterSpacing: '0.08em' }}>
                  PAYMENT DONE SUCCESSFULLY
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#94a3b8', fontSize: 11, fontWeight: 700 }}>
                <Printer size={16} color="#ff1e2d" /> FX-PRO 9000
              </div>
            </div>

            <div
              style={{
                background: '#040507',
                borderRadius: 10,
                padding: '10px 14px',
                border: '1px solid rgba(255, 30, 45, 0.45)',
                boxShadow: 'inset 0 0 18px rgba(255, 30, 45, 0.14)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <span className="font-display" style={{ fontSize: 11, color: '#cbd5e1', fontWeight: 600 }}>
                {stage === 'printing' ? 'THERMAL HEAD ACTIVE...' : 'TICKET EJECTED • READY'}
              </span>
              <span className="font-display" style={{ fontSize: 11, fontWeight: 800, color: stage === 'printing' ? '#ff1e2d' : '#22c55e' }}>
                {stage === 'printing' ? 'PRINTING' : 'COMPLETE'}
              </span>
            </div>

            <div
              style={{
                position: 'relative',
                height: 14,
                background: '#020204',
                borderRadius: 999,
                border: '1px solid rgba(255,255,255,0.12)',
                boxShadow: 'inset 0 5px 10px rgba(0,0,0,0.95)',
                overflow: 'hidden',
              }}
            >
              {stage === 'printing' && (
                <motion.div
                  animate={{ x: ['-30%', '130%', '-30%'] }}
                  transition={{ repeat: Infinity, duration: 0.55, ease: 'linear' }}
                  style={{
                    position: 'absolute',
                    top: 2,
                    bottom: 2,
                    width: '32%',
                    background: 'linear-gradient(90deg, transparent, #ff1e2d, #ffffff, #ff1e2d, transparent)',
                    boxShadow: '0 0 16px #ff1e2d',
                  }}
                />
              )}
            </div>
          </motion.div>

          {/* Step-by-Step Mechanical Paper Feed Ticket */}
          <div style={{ width: '92%', overflow: 'hidden', position: 'relative', zIndex: 2, marginTop: -5 }}>
            <motion.div
              id="printable-ticket"
              ref={ticketRef}
              initial={{ y: -440 }}
              animate={{ y: [-440, -340, -240, -140, -55, 0] }}
              transition={{
                duration: 2.0,
                times: [0, 0.2, 0.42, 0.65, 0.85, 1],
                ease: 'easeOut',
              }}
              style={{
                background: '#ffffff',
                color: '#050507',
                padding: '22px 20px 20px',
                boxShadow: '0 22px 55px rgba(0,0,0,0.7)',
                borderTop: '4px solid #ff1e2d',
                position: 'relative',
              }}
            >
              <div style={{ textAlign: 'center', borderBottom: '2px dashed #cbd5e1', paddingBottom: 14, marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#16a34a', fontSize: 10, fontWeight: 800 }}>
                    <CheckCircle2 size={13} /> OFFICIAL PASS
                  </span>
                  {stage === 'ready' && (
                    <motion.span
                      initial={{ scale: 2, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      style={{
                        border: '1.5px solid #16a34a',
                        color: '#16a34a',
                        padding: '2px 7px',
                        borderRadius: 4,
                        fontSize: 9,
                        fontWeight: 900,
                      }}
                    >
                      PAID &amp; LOCKED
                    </motion.span>
                  )}
                </div>

                <div className="font-hero" style={{ fontSize: 21, letterSpacing: '0.04em', color: '#050507' }}>
                  FRAGZEN ARENA
                </div>
                <div style={{ fontSize: 10, color: '#475569', fontWeight: 700, letterSpacing: '0.12em' }}>
                  PLAY • COMPETE • CONQUER
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 10, color: '#64748b', fontWeight: 700 }}>BOOKING CODE</div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: '#ff1e2d', letterSpacing: '0.06em' }}>
                    {booking.bookingCode}
                  </div>
                </div>
                <QRCodeSVG value={`${booking.bookingCode}|${booking.squadName}|${booking.transactionId}`} size={66} />
              </div>

              <div style={{ fontSize: 12, display: 'grid', gap: 5, marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b' }}>Squad:</span>
                  <strong>{booking.squadName}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b' }}>Date:</span>
                  <strong>{booking.date}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b' }}>Meal:</span>
                  <strong>{booking.foodItems?.[0]?.name || 'Sandwiches'}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#64748b' }}>UTR / Ref:</span>
                  <strong>{booking.transactionId}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6, borderTop: '1px dashed #cbd5e1', fontSize: 14 }}>
                  <strong>TOTAL PAID</strong>
                  <strong style={{ color: '#16a34a' }}>₹{booking.totalAmount}</strong>
                </div>
              </div>

              <div style={{ background: '#fff1f2', border: '1px solid #fecdd3', borderRadius: 8, padding: '8px 10px', fontSize: 10, marginBottom: 10, color: '#881337', lineHeight: 1.45 }}>
                <strong>VENUE:</strong> Fragzen Arena HQ — 3rd &amp; 4th Floor, 39/40, Lady Curzon Rd, off Infantry Rd, Shivaji Nagar, Bengaluru 560001
              </div>

              <div style={{ background: '#f1f5f9', borderRadius: 8, padding: '8px 10px', fontSize: 11, marginBottom: 14 }}>
                <div style={{ fontWeight: 800, color: '#0f172a', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <ShieldCheck size={13} color="#ff1e2d" /> 4-PLAYER ROSTER (PHONE ONLY)
                </div>
                {booking.players?.map((p, i) => (
                  <div key={i} style={{ color: '#334155', fontWeight: 500 }}>
                    {i + 1}. {p.name} ({p.pubgId})
                  </div>
                ))}
              </div>

              {/* Action Buttons (Hidden when printing or exporting PDF) */}
              <div className="no-print" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{
                    padding: '9px 10px',
                    borderRadius: 8,
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#050507',
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                  }}
                >
                  <Printer size={13} /> PRINT TICKET
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={pdfBusy}
                  style={{
                    padding: '9px 10px',
                    borderRadius: 8,
                    border: '1px solid #cbd5e1',
                    background: '#f8fafc',
                    color: '#050507',
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                  }}
                >
                  <FileDown size={13} color="#ff1e2d" /> {pdfBusy ? 'SAVING...' : 'SAVE PDF'}
                </button>
                <button
                  type="button"
                  onClick={handleSharePdf}
                  disabled={pdfBusy}
                  style={{
                    padding: '9px 10px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#0f172a',
                    color: '#ffffff',
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                  }}
                >
                  <Share2 size={13} /> SHARE PDF
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  style={{
                    padding: '9px 10px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#ff1e2d',
                    color: '#ffffff',
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                  }}
                >
                  DASHBOARD <ArrowRight size={13} />
                </button>
              </div>
            </motion.div>

            {/* Serrated Thermal Receipt Bottom Teeth */}
            <div
              className="no-print"
              style={{
                height: 10,
                width: '100%',
                background:
                  'linear-gradient(135deg, #ffffff 50%, transparent 50%) -8px 0 / 16px 10px repeat-x, linear-gradient(225deg, #ffffff 50%, transparent 50%) -8px 0 / 16px 10px repeat-x',
              }}
            />
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
