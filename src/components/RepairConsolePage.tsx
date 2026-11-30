import React, { useState, useRef, useMemo } from 'react';
import {
  ChevronRight,
  Wrench,
  ShieldCheck,
  Truck,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  Phone,
  MessageCircle,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  Flame,
  Gamepad,
  Gamepad2,
  Tv,
  Disc,
  Power,
  Layers,
  ArrowRight,
  X,
  UploadCloud,
  Camera,
  Image as ImageIcon,
  AlertCircle,
  Loader2,
  User,
  Mail,
  MapPin
} from 'lucide-react';
import { Category, Platform, Product } from '../types/store';
import { submitRepairRequestToDB, uploadRequestPhotos } from '../lib/supabase';

interface RepairConsolePageProps {
  onNavigateHome: () => void;
  onNavigateCategory: (category: Category | 'all', platform?: Platform | 'all') => void;
  onSelectProduct?: (product: Product) => void;
}

interface RepairIssueOption {
  id: string;
  title: string;
  desc: string;
  price: number;
  turnaround: string;
  popular?: boolean;
  iconName: 'tv' | 'flame' | 'gamepad' | 'disc' | 'power' | 'cpu';
}

const REPAIR_ISSUES: Record<string, RepairIssueOption[]> = {
  ps5: [
    {
      id: 'ps5-hdmi',
      title: 'HDMI 2.1 Port Replacement',
      desc: 'Fix bent pins, loose socket, black screen or 4K 120Hz signal dropping.',
      price: 1799,
      turnaround: '24 Hours',
      popular: true,
      iconName: 'tv'
    },
    {
      id: 'ps5-thermal',
      title: 'Liquid Metal & Deep Thermal Service',
      desc: 'Ultrasonic cleaning, dry liquid metal respread, thermal pads & silent fan.',
      price: 999,
      turnaround: '24 Hours',
      popular: true,
      iconName: 'flame'
    },
    {
      id: 'ps5-disc',
      title: 'Ultra HD Blu-Ray Laser & Mechanism',
      desc: 'Fix discs not reading, scratching, stuck disc roller or laser blindness.',
      price: 1599,
      turnaround: '24-48 Hours',
      iconName: 'disc'
    },
    {
      id: 'ps5-power',
      title: 'Power Supply (PSU) / BLOD Repair',
      desc: 'Fix console suddenly turning off while gaming, 1-beep shutoff, power surge.',
      price: 2499,
      turnaround: '48 Hours',
      popular: true,
      iconName: 'power'
    },
    {
      id: 'ps5-usb',
      title: 'Front USB Type-C & Type-A Port Solder',
      desc: 'Fix loose or broken front USB ports, controllers not charging wired.',
      price: 899,
      turnaround: '24 Hours',
      iconName: 'tv'
    },
    {
      id: 'ps5-wifi',
      title: 'Wi-Fi & Bluetooth Controller Sync IC',
      desc: 'Fix DualSense disconnecting wirelessly, AW-XM510 IC & antenna repair.',
      price: 1899,
      turnaround: '48 Hours',
      iconName: 'gamepad'
    },
    {
      id: 'ps5-software',
      title: 'Safe Mode Loop / Storage Error CE-108255-1',
      desc: 'Corrupted system rebuild, NAND re-flash, clean OS restoration.',
      price: 799,
      turnaround: '24 Hours',
      iconName: 'cpu'
    },
    {
      id: 'ps5-motherboard',
      title: 'Motherboard Chip-Level Diagnostic',
      desc: 'Liquid damage, power rail shorts, Southbridge replacement, fuse restoration.',
      price: 1999,
      turnaround: '48-72 Hours',
      iconName: 'cpu'
    }
  ],
  ps4: [
    {
      id: 'ps4-thermal',
      title: 'Thermal Overhaul & Fan Noise Fix',
      desc: 'Fix PS4 jet engine fan noise, Arctic MX-6 paste application, heat sink unblock.',
      price: 899,
      turnaround: '24 Hours',
      popular: true,
      iconName: 'flame'
    },
    {
      id: 'ps4-hdmi',
      title: 'HDMI Port & Panasonic IC Chip',
      desc: 'White Light of Death (WLOD) repair, bent HDMI port pins, no signal display.',
      price: 1499,
      turnaround: '24 Hours',
      popular: true,
      iconName: 'tv'
    },
    {
      id: 'ps4-hdd',
      title: 'Hard Drive (HDD) Failure & Error SU-42118-0',
      desc: 'Fix Cannot start the PS4, flashing blue light loop, 1TB Seagate drive upgrade.',
      price: 1199,
      turnaround: '24 Hours',
      popular: true,
      iconName: 'cpu'
    },
    {
      id: 'ps4-laser',
      title: 'Optical Laser Lens & Auto-Eject Sensor',
      desc: 'Fix unrecognized disc error, optical drive roller eject issue, continuous beeping.',
      price: 1299,
      turnaround: '24-48 Hours',
      iconName: 'disc'
    },
    {
      id: 'ps4-power',
      title: 'Power Supply Unit Replacement',
      desc: 'Fix console not powering on, no beeps, power board replacement.',
      price: 1899,
      turnaround: '24-48 Hours',
      iconName: 'power'
    },
    {
      id: 'ps4-blod',
      title: 'Southbridge IC / BLOD Micro-soldering',
      desc: 'Pulsing Blue Light of Death fix, APU re-balling, power rail fuse repair.',
      price: 2199,
      turnaround: '48-72 Hours',
      iconName: 'cpu'
    }
  ],
  xbox: [
    {
      id: 'xbox-hdmi',
      title: 'Xbox Series X/S HDMI Port Repair',
      desc: 'Official 4K 120Hz HDMI port replacement with micro-soldering.',
      price: 1899,
      turnaround: '24 Hours',
      popular: true,
      iconName: 'tv'
    },
    {
      id: 'xbox-thermal',
      title: 'Thermal Cleaning & Fan Service',
      desc: 'Deep internal vapor chamber cleaning & premium thermal interface paste.',
      price: 999,
      turnaround: '24 Hours',
      iconName: 'flame'
    },
    {
      id: 'xbox-disc',
      title: 'Series X Disc Drive Laser Repair',
      desc: 'Optical drive pickup lens replacement & drive calibration.',
      price: 1699,
      turnaround: '48 Hours',
      iconName: 'disc'
    },
    {
      id: 'xbox-storage',
      title: 'Green Screen of Death / Error E100/E101 Fix',
      desc: 'Internal NVMe SSD / HDD partition rebuild, offline OSU1 update restoration.',
      price: 1499,
      turnaround: '24-48 Hours',
      popular: true,
      iconName: 'cpu'
    },
    {
      id: 'xbox-power',
      title: 'Power Supply Unit Diagnostic',
      desc: 'Short circuit protection recovery & internal PSU rebuild.',
      price: 2299,
      turnaround: '48 Hours',
      iconName: 'power'
    },
    {
      id: 'xbox-sync',
      title: 'Controller Wireless Sync / RF Module',
      desc: 'Fix controllers not syncing wirelessly, front RF antenna board swap.',
      price: 1299,
      turnaround: '24 Hours',
      iconName: 'gamepad'
    }
  ],
  nintendo: [
    {
      id: 'switch-charging',
      title: 'USB Type-C & M92T36 Power IC Repair',
      desc: 'Fix Switch not charging, dead battery indicator, dock mode output failure.',
      price: 1499,
      turnaround: '24 Hours',
      popular: true,
      iconName: 'power'
    },
    {
      id: 'switch-joycon',
      title: 'Joy-Con Drift / Hall Effect Magnetic Upgrade',
      desc: 'Fix drifting analog sticks, zero-friction electromagnetic sensors fitted.',
      price: 599,
      turnaround: 'Same Day',
      popular: true,
      iconName: 'gamepad'
    },
    {
      id: 'switch-screen',
      title: 'LCD / OLED Screen & Touch Glass Digitizer',
      desc: 'Fix cracked screen, bleeding colors, unresponsive touch layer.',
      price: 2299,
      turnaround: '24-48 Hours',
      iconName: 'tv'
    },
    {
      id: 'switch-battery',
      title: 'OEM Battery Replacement',
      desc: 'Fix battery draining fast or swelling, original high-capacity cell.',
      price: 899,
      turnaround: 'Same Day',
      iconName: 'power'
    },
    {
      id: 'switch-card-reader',
      title: 'Game Card Reader & Audio Jack Board',
      desc: 'Fix The game card could not be read error and crackling headphone jack.',
      price: 1199,
      turnaround: '24 Hours',
      iconName: 'disc'
    },
    {
      id: 'switch-thermal',
      title: 'Cooling Fan & Thermal Repaste',
      desc: 'Fix loud buzzing fan noise, console overheating and going to sleep.',
      price: 699,
      turnaround: 'Same Day',
      iconName: 'flame'
    }
  ],
  controller: [
    {
      id: 'ctrl-drift-standard',
      title: 'DualSense / Xbox Analog Stick Drift Fix',
      desc: 'Replace worn potentiometer sensors with calibrated Alps ALPS modules.',
      price: 699,
      turnaround: 'Same Day',
      popular: true,
      iconName: 'gamepad'
    },
    {
      id: 'ctrl-drift-hall',
      title: 'Hall Effect Magnetic Joysticks Upgrade',
      desc: 'Never get stick drift again! Electromagnetic zero-friction sensor installation.',
      price: 1199,
      turnaround: '24 Hours',
      popular: true,
      iconName: 'gamepad'
    },
    {
      id: 'ctrl-trigger',
      title: 'Adaptive Trigger Spring & Motor Repair',
      desc: 'Fix broken DualSense L2/R2 spring, loose haptic feedback gear.',
      price: 499,
      turnaround: 'Same Day',
      iconName: 'gamepad'
    },
    {
      id: 'ctrl-usbc',
      title: 'USB-C Charging Port Solder Repair',
      desc: 'Fix loose controller charging cable, damaged pins, controller not turning on.',
      price: 499,
      turnaround: 'Same Day',
      iconName: 'tv'
    },
    {
      id: 'ctrl-battery',
      title: 'Extended Battery Replacement',
      desc: 'New high-capacity OEM battery cell for longer wireless gaming sessions.',
      price: 599,
      turnaround: 'Same Day',
      iconName: 'power'
    },
    {
      id: 'ctrl-buttons',
      title: 'Conductive Rubber Pads & D-Pad Buttons Fix',
      desc: 'Fix sticky X/O/Square/Triangle buttons, unresponsive directional pad.',
      price: 399,
      turnaround: 'Same Day',
      iconName: 'gamepad'
    }
  ]
};

export const RepairConsolePage: React.FC<RepairConsolePageProps> = ({
  onNavigateHome,
  onNavigateCategory,
}) => {
  const [selectedDevice, setSelectedDevice] = useState<'ps5' | 'ps4' | 'xbox' | 'nintendo' | 'controller'>('ps5');
  const [selectedIssueId, setSelectedIssueId] = useState<string>('ps5-hdmi');
  const [urgency, setUrgency] = useState<'standard' | 'express'>('standard');
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // Booking Modal
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [bookingId, setBookingId] = useState('');
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    city: '',
    address: '',
    pincode: '',
    consoleSerial: '',
    preferredDate: '',
    preferredTimeSlot: 'afternoon',
    problemDescription: '',
    includedItems: 'console-only'
  });

  // Product Photos State (Min 3, Max 5 with different angles)
  const [selectedPhotos, setSelectedPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number; percent: number } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const availableIssues = REPAIR_ISSUES[selectedDevice] || REPAIR_ISSUES.ps5;
  const currentIssue =
    availableIssues.find((it) => it.id === selectedIssueId) || availableIssues[0];

  const deviceName =
    selectedDevice === 'ps5'
      ? 'PlayStation 5 (Slim / Fat / Pro)'
      : selectedDevice === 'ps4'
      ? 'PlayStation 4 (Pro / Slim / Fat)'
      : selectedDevice === 'xbox'
      ? 'Xbox Series X|S / Xbox One'
      : 'DualSense / Wireless Controller';

  const expressSurcharge = urgency === 'express' ? 300 : 0;
  const totalEstimatedCost = currentIssue.price + expressSurcharge;

  // Field touch tracking for instant validation feedback
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const handleBlur = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  // Form input sanitizers: ensure users can only type valid characters
  const handleNameChange = (val: string) => {
    // Only letters, spaces, dots, and hyphens (strips numbers and special chars)
    const clean = val.replace(/[^a-zA-Z\s.'-]/g, '').slice(0, 60);
    setFormData((prev) => ({ ...prev, fullName: clean }));
  };

  const handlePhoneChange = (val: string) => {
    let clean = val.replace(/\D/g, '');
    if (clean.length > 10 && clean.startsWith('91')) {
      clean = clean.slice(2);
    }
    setFormData((prev) => ({ ...prev, phone: clean.slice(0, 10) }));
  };

  const handleEmailChange = (val: string) => {
    setFormData((prev) => ({ ...prev, email: val.trim() }));
  };

  const handleCityChange = (val: string) => {
    // Letters, spaces, and hyphens only
    const clean = val.replace(/[^a-zA-Z\s-]/g, '').slice(0, 40);
    setFormData((prev) => ({ ...prev, city: clean }));
  };

  const handlePincodeChange = (val: string) => {
    // Digits only, exactly 6 characters max
    const clean = val.replace(/\D/g, '').slice(0, 6);
    setFormData((prev) => ({ ...prev, pincode: clean }));
  };

  const handleAddressChange = (val: string) => {
    setFormData((prev) => ({ ...prev, address: val.slice(0, 250) }));
  };

  // Memoized comprehensive validation errors
  const formValidationErrors = useMemo(() => {
    const errs: Record<string, string | null> = {};

    // Full Name
    const cleanName = formData.fullName.trim();
    if (!cleanName) {
      errs.fullName = 'Full Name is required';
    } else if (cleanName.length < 3) {
      errs.fullName = 'Full Name must be at least 3 letters';
    } else if (!/^[a-zA-Z\s.']{3,60}$/.test(cleanName)) {
      errs.fullName = 'Name can only contain alphabets and spaces';
    } else {
      errs.fullName = null;
    }

    // Phone
    const digitsOnly = formData.phone.replace(/\D/g, '');
    if (!digitsOnly) {
      errs.phone = 'Mobile number is required';
    } else if (digitsOnly.length !== 10) {
      errs.phone = 'Mobile number must be exactly 10 digits';
    } else if (!/^[6-9]\d{9}$/.test(digitsOnly)) {
      errs.phone = 'Must be a valid Indian mobile number starting with 6, 7, 8, or 9';
    } else {
      errs.phone = null;
    }

    // Email
    const cleanEmail = formData.email.trim();
    if (!cleanEmail) {
      errs.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(cleanEmail)) {
      errs.email = 'Please enter a valid email address (e.g. name@domain.com)';
    } else {
      errs.email = null;
    }

    // City
    const cleanCity = formData.city.trim();
    if (!cleanCity) {
      errs.city = 'City is required';
    } else if (cleanCity.length < 2) {
      errs.city = 'City must be at least 2 letters';
    } else if (!/^[a-zA-Z\s-]{2,40}$/.test(cleanCity)) {
      errs.city = 'City can only contain alphabets and spaces';
    } else {
      errs.city = null;
    }

    // Pincode
    const cleanPin = formData.pincode.trim();
    if (!cleanPin) {
      errs.pincode = 'PIN Code is required';
    } else if (!/^[1-9][0-9]{5}$/.test(cleanPin)) {
      errs.pincode = 'Must be a valid 6-digit Indian PIN Code';
    } else {
      errs.pincode = null;
    }

    // Address
    const cleanAddress = formData.address.trim();
    if (!cleanAddress) {
      errs.address = 'Complete pickup address is required';
    } else if (cleanAddress.length < 10) {
      errs.address = 'Address must be at least 10 characters (include flat/house & street)';
    } else {
      errs.address = null;
    }

    // Photos
    if (selectedPhotos.length < 3) {
      errs.photos = `Please upload at least 3 photos from different angles (${selectedPhotos.length}/3 uploaded)`;
    } else if (selectedPhotos.length > 5) {
      errs.photos = 'Maximum 5 photos allowed. Please remove extra photos.';
    } else {
      errs.photos = null;
    }

    return errs;
  }, [formData, selectedPhotos]);

  // Photo handlers with strict file validation
  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const incomingFiles = Array.from(e.target.files);

    // Validate only genuine image types
    const validImages = incomingFiles.filter((f) => f.type.startsWith('image/'));
    if (validImages.length < incomingFiles.length) {
      setFormError('Only image files (JPG, PNG, WebP) are allowed. Non-image files were skipped.');
    }

    // Validate size limit (max 15MB per photo)
    const oversized = validImages.filter((f) => f.size > 15 * 1024 * 1024);
    if (oversized.length > 0) {
      setFormError('Some images exceed 15MB. Please upload photos under 15MB each.');
      return;
    }

    // Check maximum 5 pictures limit
    const combinedFiles = [...selectedPhotos, ...validImages].slice(0, 5);
    if (selectedPhotos.length + validImages.length > 5) {
      setFormError('Maximum 5 product photos allowed.');
    } else if (combinedFiles.length >= 3) {
      setFormError(null);
    }

    setSelectedPhotos(combinedFiles);

    // Generate previews
    const newPreviews = combinedFiles.map((file) => URL.createObjectURL(file));
    setPhotoPreviews((prev) => {
      prev.forEach((url) => URL.revokeObjectURL(url));
      return newPreviews;
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemovePhoto = (index: number) => {
    const updatedPhotos = selectedPhotos.filter((_, i) => i !== index);
    setSelectedPhotos(updatedPhotos);

    const oldUrl = photoPreviews[index];
    if (oldUrl) URL.revokeObjectURL(oldUrl);
    setPhotoPreviews((prev) => prev.filter((_, i) => i !== index));

    if (updatedPhotos.length < 3) {
      setFormError('Please keep at least 3 photos from different angles (Front, Damaged area, Serial sticker).');
    } else {
      setFormError(null);
    }
  };

  const waMessage = encodeURIComponent(
    `Hi DJN Tech! I need a repair quote for my gaming hardware:\n\n` +
    `• Device: ${deviceName}\n` +
    `• Issue: ${currentIssue.title}\n` +
    `• Service: ${urgency === 'express' ? 'Express (Same-Day / 24h)' : 'Standard'}\n` +
    `• Estimated Cost: ₹${totalEstimatedCost.toLocaleString('en-IN')}\n\n` +
    `Please assist me with doorstep pickup / service center instructions.`
  );

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Mark all fields touched
    setTouched({
      fullName: true,
      phone: true,
      email: true,
      city: true,
      pincode: true,
      address: true,
      photos: true,
    });

    // Check for any validation error
    const errorEntries = Object.entries(formValidationErrors).filter(([_, err]) => err !== null);
    if (errorEntries.length > 0) {
      const firstErrorMessage = errorEntries[0][1];
      setFormError(firstErrorMessage || 'Please fill in all required fields with valid details.');
      return;
    }

    const newId = `DJN-FIX-${Math.floor(100000 + Math.random() * 900000)}`;
    setIsUploading(true);

    try {
      // 1. Upload photos to 'sell and repair request' Supabase bucket
      let uploadedPhotoUrls: string[] = [];
      try {
        uploadedPhotoUrls = await uploadRequestPhotos(
          selectedPhotos,
          'repair',
          newId,
          (progress) => setUploadProgress(progress)
        );
      } catch (uploadErr: any) {
        console.warn('[Supabase Storage] Photo upload encountered an error:', uploadErr);
        setFormError(uploadErr.message || 'Failed to upload product photos. Please try again or contact support.');
        setIsUploading(false);
        return;
      }

      // 2. Persist to repair_requests table
      const success = await submitRepairRequestToDB({
        id: newId,
        consoleType: deviceName,
        issueId: currentIssue.id,
        issueTitle: currentIssue.title,
        estimatedCost: totalEstimatedCost,
        customerName: formData.fullName,
        customerPhone: formData.phone,
        customerEmail: formData.email,
        pickupAddress: formData.address,
        city: formData.city,
        pincode: formData.pincode,
        photos: uploadedPhotoUrls,
        notes: `${formData.problemDescription ? 'Problem: ' + formData.problemDescription + ' | ' : ''}Items: ${formData.includedItems}, Serial: ${formData.consoleSerial || 'N/A'}, Urgency: ${urgency}, Slot: ${formData.preferredDate || 'Earliest'} ${formData.preferredTimeSlot}`,
      });

      if (success) {
        setBookingId(newId);
        setBookingSuccess(true);
        try {
          const stored = JSON.parse(localStorage.getItem('djn_user_repairs') || '[]');
          if (!stored.includes(newId)) {
            localStorage.setItem('djn_user_repairs', JSON.stringify([newId, ...stored]));
          }
        } catch (e) {
          console.warn('[LocalStorage] Could not cache repair request id:', e);
        }
      } else {
        setFormError('Could not save your repair booking. Please check your connection and try again.');
      }
    } catch (err: any) {
      console.error('[Repair Form] Error submitting request:', err);
      setFormError(err.message || 'An unexpected error occurred. Please try again.');
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
    }
  };

  const faqs = [
    {
      q: 'What is your No-Fix No-Fee Policy?',
      a: 'We believe in 100% honesty. If our certified technicians inspect your console and it is determined beyond economical repair, you pay absolutely zero diagnostic fees.'
    },
    {
      q: 'Do you offer a warranty on console repairs?',
      a: 'Yes! Every repair completed by DJN Tech comes with our comprehensive 90-Day Repair Warranty. If the same hardware component fails within 90 days, we service it under warranty completely free of charge.'
    },
    {
      q: 'How does doorstep pickup work across India?',
      a: 'Once you schedule a pickup, our insured courier partner collects your console securely packaged from your doorstep in cities like Chennai, Coimbatore, Bengaluru, Mumbai, Delhi, Hyderabad, and all Tier 1/2 pin codes.'
    },
    {
      q: 'What are Hall Effect Joysticks for controllers?',
      a: 'Standard controller thumbsticks use physical carbon potentiometers that wear down and cause stick drift. Hall Effect joysticks use magnetic fields and sensors with zero physical friction, meaning they never drift for the lifetime of your controller.'
    },
    {
      q: 'Will my save data or accounts be wiped during repair?',
      a: 'No! Unlike official service centers that swap units and wipe everything, we perform hardware-level component repair. Your internal SSD, save games, user accounts, and trophies remain 100% untouched.'
    }
  ];

  return (
    <div className="w-full bg-[#f8f9fa] dark:bg-[#0b0f17] min-h-screen py-6 sm:py-10 text-[#212121] dark:text-gray-100 transition-colors duration-200">
      <div className="max-w-[1720px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12">
        
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-1.5 text-xs text-[#6b7280] dark:text-gray-400 mb-6">
          <button
            onClick={onNavigateHome}
            className="hover:text-[#1a73e8] dark:hover:text-[#60a5fa] transition-colors font-medium cursor-pointer"
          >
            Home
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-[#9ca3af] dark:text-gray-600" />
          <span className="text-[#111827] dark:text-white font-semibold">
            Repair Your Console
          </span>
        </div>

        {/* Page Title & Overview */}
        <div className="mb-8 pb-6 border-b border-gray-200 dark:border-gray-800">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white mb-2">
            Console & Controller Repairs
          </h1>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 max-w-3xl leading-relaxed">
            Professional diagnostics and hardware repair for PlayStation, Xbox, and controllers. Genuine OEM components, 90-day repair warranty coverage, and insured doorstep pickup.
          </p>
        </div>

        {/* Repair Estimator Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-16">
          
          {/* Left Column: Interactive Selection */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Step 1: Select Console / Hardware */}
            <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[#e5e7eb] dark:border-[#1e293b] p-5 sm:p-7 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base sm:text-lg font-bold text-[#111827] dark:text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">1</span>
                  Select Hardware To Repair
                </h2>
                <span className="text-xs text-[#6b7280] dark:text-gray-400">Step 1 of 2</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  { id: 'ps5', label: 'PlayStation 5', sub: 'Slim, Pro, Fat', tag: 'PS5' },
                  { id: 'ps4', label: 'PlayStation 4', sub: 'Pro, Slim, Fat', tag: 'PS4' },
                  { id: 'xbox', label: 'Xbox Consoles', sub: 'Series X|S, One', tag: 'XBOX' },
                  { id: 'nintendo', label: 'Nintendo Switch', sub: 'OLED, V2, Lite', tag: 'SWITCH' },
                  { id: 'controller', label: 'Controllers', sub: 'DualSense, Xbox', tag: 'CTRL' },
                ].map((d) => (
                  <button
                    key={d.id}
                    onClick={() => {
                      setSelectedDevice(d.id as any);
                      const first = REPAIR_ISSUES[d.id]?.[0];
                      if (first) setSelectedIssueId(first.id);
                    }}
                    className={`p-3.5 sm:p-4 rounded-xl border text-center transition-all cursor-pointer ${
                      selectedDevice === d.id
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold shadow-xs ring-1 ring-blue-500/20'
                        : 'border-[#e5e7eb] dark:border-[#2d3748] hover:border-gray-400 dark:hover:border-gray-600 text-[#4b5563] dark:text-gray-300'
                    }`}
                  >
                    <span className="inline-block text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 mb-2">{d.tag}</span>
                    <p className="text-xs sm:text-sm font-bold text-[#111827] dark:text-white">{d.label}</p>
                    <p className="text-[11px] text-[#6b7280] dark:text-gray-400 mt-0.5">{d.sub}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Select Issue / Repair Needed */}
            <div className="bg-white dark:bg-[#111827] rounded-2xl border border-[#e5e7eb] dark:border-[#1e293b] p-5 sm:p-7 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base sm:text-lg font-bold text-[#111827] dark:text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">2</span>
                  Select Hardware Issue / Service
                </h2>
                <span className="text-xs text-[#6b7280] dark:text-gray-400">Step 2 of 2</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {availableIssues.map((issue) => (
                  <button
                    key={issue.id}
                    onClick={() => setSelectedIssueId(issue.id)}
                    className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                      selectedIssueId === issue.id
                        ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 shadow-xs ring-1 ring-blue-500/20'
                        : 'border-[#e5e7eb] dark:border-[#2d3748] hover:border-gray-400 dark:hover:border-gray-600 text-[#1f2937] dark:text-gray-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs sm:text-sm font-bold text-[#111827] dark:text-white">
                          {issue.title}
                        </span>
                        {issue.popular && (
                          <span className="text-[9px] bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded font-bold">
                            FREQUENT
                          </span>
                        )}
                      </div>
                      <p className="text-[11.5px] text-[#6b7280] dark:text-gray-400 leading-relaxed mb-3">
                        {issue.desc}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2.5 border-t border-[#f3f4f6] dark:border-[#1e293b] text-xs">
                      <span className="font-extrabold text-[#111827] dark:text-white text-sm">
                        ₹{issue.price.toLocaleString('en-IN')}
                      </span>
                      <span className="text-[11px] text-[#6b7280] dark:text-gray-400 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-blue-500" />
                        {issue.turnaround}
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              {/* Service Speed Toggle */}
              <div className="mt-6 pt-5 border-t border-[#f0f2f5] dark:border-[#1e293b]">
                <p className="text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider mb-2.5">
                  Service Speed Option
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setUrgency('standard')}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                      urgency === 'standard'
                        ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30'
                        : 'border-[#e5e7eb] dark:border-[#2d3748]'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#111827] dark:text-white">Standard Diagnostic & Bench Test</p>
                    <p className="text-[11px] text-[#6b7280] dark:text-gray-400">Regular queue · Included in base price</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setUrgency('express')}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                      urgency === 'express'
                        ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30'
                        : 'border-[#e5e7eb] dark:border-[#2d3748]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-[#111827] dark:text-white">Express Priority Bench</p>
                      <span className="text-[10px] font-bold text-blue-600">+₹300</span>
                    </div>
                    <p className="text-[11px] text-[#6b7280] dark:text-gray-400">Immediate diagnostic inspection</p>
                  </button>
                </div>
              </div>

            </div>

          </div>

          {/* Right Column: Live Repair Quote Summary */}
          <div className="lg:col-span-4">
            <div className="sticky top-28 bg-white dark:bg-[#111827] rounded-3xl border border-[#e5e7eb] dark:border-[#1e293b] p-6 shadow-xl space-y-6">
              
              <div className="border-b border-[#f0f2f5] dark:border-[#1e293b] pb-4">
                <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider block mb-1">
                  Fixed Repair Quote
                </span>
                <h3 className="text-lg font-extrabold text-[#111827] dark:text-white leading-snug">
                  {currentIssue.title}
                </h3>
                <p className="text-xs text-[#6b7280] dark:text-gray-400 mt-1">
                  Hardware: <strong className="text-[#111827] dark:text-white">{deviceName}</strong>
                </p>
              </div>

              {/* Price card */}
              <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/40">
                <div className="flex items-center justify-between text-xs font-semibold text-blue-800 dark:text-blue-300 mb-1">
                  <span>Estimated Total (Parts + Labor)</span>
                  <span className="bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded text-[10px] font-bold">
                    90-DAY WARRANTY
                  </span>
                </div>
                <div className="text-3xl font-black text-blue-600 dark:text-blue-400 tracking-tight">
                  ₹{totalEstimatedCost.toLocaleString('en-IN')}
                </div>
                <div className="flex items-center gap-2 text-[11px] text-blue-700 dark:text-blue-300 mt-2">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Turnaround: {currentIssue.turnaround}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3 pt-2">
                <button
                  onClick={() => setIsBookingOpen(true)}
                  className="w-full bg-[#111827] dark:bg-blue-600 hover:bg-[#1a73e8] dark:hover:bg-blue-700 text-white font-bold py-3.5 px-4 rounded-xl text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Truck className="w-4 h-4 text-emerald-400" />
                  <span>Schedule Free Doorstep Pickup</span>
                </button>

                <a
                  href={`https://wa.me/918446439374?text=${waMessage}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full bg-[#25d366] hover:bg-[#20ba59] text-white font-bold py-3 px-4 rounded-xl text-sm transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Chat with Technician (+91 84464 39374)</span>
                </a>
              </div>

              {/* Assurances */}
              <div className="pt-3 border-t border-[#f0f2f5] dark:border-[#1e293b] text-[11px] text-[#6b7280] dark:text-gray-400 space-y-1.5">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>No Fix, No Fee — ₹0 if not repairable</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Your save games and SSD data remain untouched</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Testing video shared prior to dispatch</span>
                </div>
              </div>

            </div>
          </div>

        </div>

        {/* 4 Steps: How Repair Process Works */}
        <section className="bg-white dark:bg-[#111827] rounded-3xl border border-[#e5e7eb] dark:border-[#1e293b] p-6 sm:p-10 md:p-12 mb-16 shadow-xs">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111827] dark:text-white tracking-tight">
              Our 4-Step Precision Repair Process
            </h2>
            <p className="text-xs sm:text-sm text-[#6b7280] dark:text-gray-400 mt-2">
              From doorstep pickup to testing and delivery back to your hands.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                title: 'Book Pickup Online',
                desc: 'Select your console issue and lock in your transparent quote with free insured courier pickup.'
              },
              {
                step: '02',
                title: 'Microscope Inspection',
                desc: 'Our certified engineers inspect solder joints, power lines, and thermal paste under microscope.'
              },
              {
                step: '03',
                title: 'Component Repair',
                desc: 'Original OEM parts fitted with anti-static ESD tools and high-grade soldering stations.'
              },
              {
                step: '04',
                title: '2-Hour Stress Test & Return',
                desc: 'Benchmark tested with 4K games for 2 hours, then safely couriered back with 90-day warranty.'
              },
            ].map((st) => (
              <div key={st.step} className="p-5 rounded-2xl bg-[#f8f9fa] dark:bg-[#161f30] border border-[#eaedf0] dark:border-[#2d3748] relative">
                <span className="text-2xl sm:text-3xl font-black text-blue-600/40 dark:text-blue-400/30 block mb-2">
                  {st.step}
                </span>
                <h4 className="text-sm font-bold text-[#111827] dark:text-white mb-1.5">{st.title}</h4>
                <p className="text-xs text-[#6b7280] dark:text-gray-400 leading-relaxed">{st.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ Section */}
        <section className="bg-white dark:bg-[#111827] rounded-3xl border border-[#e5e7eb] dark:border-[#1e293b] p-6 sm:p-10 mb-16 shadow-xs max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-extrabold text-[#111827] dark:text-white tracking-tight">
              Frequently Asked Questions About Console Repairs
            </h2>
            <p className="text-xs text-[#6b7280] dark:text-gray-400 mt-1">
              Clear answers regarding warranty, parts, and safety.
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#e5e7eb] dark:border-[#1e293b] overflow-hidden"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full p-4 text-left flex items-center justify-between gap-4 font-semibold text-xs sm:text-sm text-[#111827] dark:text-white hover:bg-[#f9fafb] dark:hover:bg-[#161f30] transition-colors cursor-pointer"
                >
                  <span>{faq.q}</span>
                  {openFaq === idx ? (
                    <ChevronUp className="w-4 h-4 text-blue-600 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />
                  )}
                </button>
                {openFaq === idx && (
                  <div className="p-4 pt-1 bg-[#f9fafb] dark:bg-[#161f30] text-xs text-[#6b7280] dark:text-gray-300 leading-relaxed border-t border-[#eaedf0] dark:border-[#2d3748]">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

      </div>

      {/* Free Doorstep Pickup Modal */}
      {isBookingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-[#111827] rounded-3xl border border-[#e5e7eb] dark:border-[#1e293b] w-full max-w-xl max-h-[92vh] overflow-y-auto p-5 sm:p-7 shadow-2xl relative animate-in zoom-in-95 duration-200">
            
            {!bookingSuccess ? (
              <>
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#f0f2f5] dark:border-[#1e293b]">
                  <div>
                    <h3 className="text-lg font-bold text-[#111827] dark:text-white">
                      Book Console Repair Pickup
                    </h3>
                    <p className="text-xs text-[#6b7280] dark:text-gray-400">
                      {currentIssue.title} (₹{totalEstimatedCost.toLocaleString('en-IN')})
                    </p>
                  </div>
                  <button
                    onClick={() => setIsBookingOpen(false)}
                    className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-500 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {formError && (
                  <div className="mb-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{formError}</span>
                  </div>
                )}

                <form onSubmit={handleBookingSubmit} className="space-y-4 text-xs" noValidate>
                  {/* Full Name */}
                  <div>
                    <label className="block font-semibold text-[#374151] dark:text-gray-300 mb-1">
                      Full Name *
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        required
                        placeholder="e.g. Rahul Sharma"
                        value={formData.fullName}
                        onChange={(e) => handleNameChange(e.target.value)}
                        onBlur={() => handleBlur('fullName')}
                        className={`w-full pl-9 pr-9 py-2.5 rounded-xl border text-xs text-[#111827] dark:text-white bg-[#f9fafb] dark:bg-[#161f30] transition-colors focus:outline-none ${
                          touched.fullName && formValidationErrors.fullName
                            ? 'border-red-400 focus:border-red-500 bg-red-50/20'
                            : touched.fullName && !formValidationErrors.fullName
                            ? 'border-emerald-500 focus:border-emerald-600'
                            : 'border-[#e5e7eb] dark:border-[#2d3748] focus:border-blue-500'
                        }`}
                      />
                      {touched.fullName && !formValidationErrors.fullName && (
                        <CheckCircle2 className="absolute right-2.5 top-2.5 w-4 h-4 text-emerald-500" />
                      )}
                      {touched.fullName && formValidationErrors.fullName && (
                        <AlertCircle className="absolute right-2.5 top-2.5 w-4 h-4 text-red-500" />
                      )}
                    </div>
                    {touched.fullName && formValidationErrors.fullName && (
                      <p className="text-[10px] text-red-500 mt-1 font-medium">{formValidationErrors.fullName}</p>
                    )}
                  </div>

                  {/* Phone & Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* WhatsApp Mobile */}
                    <div>
                      <label className="block font-semibold text-[#374151] dark:text-gray-300 mb-1">
                        WhatsApp Number *
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-xs font-bold text-gray-500 select-none">
                          +91
                        </span>
                        <input
                          type="tel"
                          required
                          placeholder="98765 43210"
                          value={formData.phone}
                          onChange={(e) => handlePhoneChange(e.target.value)}
                          onBlur={() => handleBlur('phone')}
                          className={`w-full pl-11 pr-9 py-2.5 rounded-xl border text-xs text-[#111827] dark:text-white bg-[#f9fafb] dark:bg-[#161f30] transition-colors focus:outline-none ${
                            touched.phone && formValidationErrors.phone
                              ? 'border-red-400 focus:border-red-500 bg-red-50/20'
                              : touched.phone && !formValidationErrors.phone
                              ? 'border-emerald-500 focus:border-emerald-600'
                              : 'border-[#e5e7eb] dark:border-[#2d3748] focus:border-blue-500'
                          }`}
                        />
                        {touched.phone && !formValidationErrors.phone && (
                          <CheckCircle2 className="absolute right-2.5 top-2.5 w-4 h-4 text-emerald-500" />
                        )}
                        {touched.phone && formValidationErrors.phone && (
                          <AlertCircle className="absolute right-2.5 top-2.5 w-4 h-4 text-red-500" />
                        )}
                      </div>
                      {touched.phone && formValidationErrors.phone ? (
                        <p className="text-[10px] text-red-500 mt-1 font-medium">{formValidationErrors.phone}</p>
                      ) : (
                        <span className="text-[10px] text-gray-400 mt-0.5 block">10 digits for pickup & tracking updates</span>
                      )}
                    </div>

                    {/* Email */}
                    <div>
                      <label className="block font-semibold text-[#374151] dark:text-gray-300 mb-1">
                        Email Address *
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                        <input
                          type="email"
                          required
                          placeholder="e.g. rahul@example.com"
                          value={formData.email}
                          onChange={(e) => handleEmailChange(e.target.value)}
                          onBlur={() => handleBlur('email')}
                          className={`w-full pl-9 pr-9 py-2.5 rounded-xl border text-xs text-[#111827] dark:text-white bg-[#f9fafb] dark:bg-[#161f30] transition-colors focus:outline-none ${
                            touched.email && formValidationErrors.email
                              ? 'border-red-400 focus:border-red-500 bg-red-50/20'
                              : touched.email && !formValidationErrors.email
                              ? 'border-emerald-500 focus:border-emerald-600'
                              : 'border-[#e5e7eb] dark:border-[#2d3748] focus:border-blue-500'
                          }`}
                        />
                        {touched.email && !formValidationErrors.email && (
                          <CheckCircle2 className="absolute right-2.5 top-2.5 w-4 h-4 text-emerald-500" />
                        )}
                        {touched.email && formValidationErrors.email && (
                          <AlertCircle className="absolute right-2.5 top-2.5 w-4 h-4 text-red-500" />
                        )}
                      </div>
                      {touched.email && formValidationErrors.email && (
                        <p className="text-[10px] text-red-500 mt-1 font-medium">{formValidationErrors.email}</p>
                      )}
                    </div>
                  </div>

                  {/* City & Pincode */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-[#374151] dark:text-gray-300 mb-1">
                        City *
                      </label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. Mumbai"
                          value={formData.city}
                          onChange={(e) => handleCityChange(e.target.value)}
                          onBlur={() => handleBlur('city')}
                          className={`w-full pl-9 pr-9 py-2.5 rounded-xl border text-xs text-[#111827] dark:text-white bg-[#f9fafb] dark:bg-[#161f30] transition-colors focus:outline-none ${
                            touched.city && formValidationErrors.city
                              ? 'border-red-400 focus:border-red-500 bg-red-50/20'
                              : touched.city && !formValidationErrors.city
                              ? 'border-emerald-500 focus:border-emerald-600'
                              : 'border-[#e5e7eb] dark:border-[#2d3748] focus:border-blue-500'
                          }`}
                        />
                        {touched.city && !formValidationErrors.city && (
                          <CheckCircle2 className="absolute right-2.5 top-2.5 w-4 h-4 text-emerald-500" />
                        )}
                        {touched.city && formValidationErrors.city && (
                          <AlertCircle className="absolute right-2.5 top-2.5 w-4 h-4 text-red-500" />
                        )}
                      </div>
                      {touched.city && formValidationErrors.city && (
                        <p className="text-[10px] text-red-500 mt-1 font-medium">{formValidationErrors.city}</p>
                      )}
                    </div>

                    <div>
                      <label className="block font-semibold text-[#374151] dark:text-gray-300 mb-1">
                        Pincode *
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          required
                          maxLength={6}
                          placeholder="400013"
                          value={formData.pincode}
                          onChange={(e) => handlePincodeChange(e.target.value)}
                          onBlur={() => handleBlur('pincode')}
                          className={`w-full px-3.5 pr-9 py-2.5 rounded-xl border text-xs text-[#111827] dark:text-white bg-[#f9fafb] dark:bg-[#161f30] transition-colors focus:outline-none ${
                            touched.pincode && formValidationErrors.pincode
                              ? 'border-red-400 focus:border-red-500 bg-red-50/20'
                              : touched.pincode && !formValidationErrors.pincode
                              ? 'border-emerald-500 focus:border-emerald-600'
                              : 'border-[#e5e7eb] dark:border-[#2d3748] focus:border-blue-500'
                          }`}
                        />
                        {touched.pincode && !formValidationErrors.pincode && (
                          <CheckCircle2 className="absolute right-2.5 top-2.5 w-4 h-4 text-emerald-500" />
                        )}
                        {touched.pincode && formValidationErrors.pincode && (
                          <AlertCircle className="absolute right-2.5 top-2.5 w-4 h-4 text-red-500" />
                        )}
                      </div>
                      {touched.pincode && formValidationErrors.pincode && (
                        <p className="text-[10px] text-red-500 mt-1 font-medium">{formValidationErrors.pincode}</p>
                      )}
                    </div>
                  </div>

                  {/* Pickup Address */}
                  <div>
                    <label className="block font-semibold text-[#374151] dark:text-gray-300 mb-1">
                      Complete Pickup Address *
                    </label>
                    <textarea
                      required
                      rows={2}
                      placeholder="Door/Flat no, Street, Landmark, Area"
                      value={formData.address}
                      onChange={(e) => handleAddressChange(e.target.value)}
                      onBlur={() => handleBlur('address')}
                      className={`w-full px-3.5 py-2 rounded-xl border text-xs text-[#111827] dark:text-white bg-[#f9fafb] dark:bg-[#161f30] transition-colors focus:outline-none ${
                        touched.address && formValidationErrors.address
                          ? 'border-red-400 focus:border-red-500 bg-red-50/20'
                          : touched.address && !formValidationErrors.address
                          ? 'border-emerald-500 focus:border-emerald-600'
                          : 'border-[#e5e7eb] dark:border-[#2d3748] focus:border-blue-500'
                      }`}
                    />
                    {touched.address && formValidationErrors.address && (
                      <p className="text-[10px] text-red-500 mt-1 font-medium">{formValidationErrors.address}</p>
                    )}
                  </div>

                  {/* Product Photos Upload Section (Min 3, Max 5 with different angles) */}
                  <div className={`p-4 rounded-2xl border space-y-3 transition-colors ${
                    touched.photos && formValidationErrors.photos
                      ? 'bg-red-50/20 dark:bg-red-950/20 border-red-400 dark:border-red-800'
                      : 'bg-blue-50/50 dark:bg-blue-950/20 border-blue-200/70 dark:border-blue-900/40'
                  }`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <Camera className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                          <label className="font-bold text-[#111827] dark:text-white text-xs">
                            Upload Photos of Your Device / Issue (At least 3 photos required) *
                          </label>
                        </div>
                        <p className="text-[11px] text-[#6b7280] dark:text-gray-400 mt-0.5">
                          Please capture at least 3 photos from different angles (Max 5 photos).
                        </p>
                      </div>
                      <div className="text-right">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            selectedPhotos.length >= 3 && selectedPhotos.length <= 5
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          }`}
                        >
                          {selectedPhotos.length} / 5 photos {selectedPhotos.length >= 3 ? '✓' : '(Min 3)'}
                        </span>
                      </div>
                    </div>

                    {touched.photos && formValidationErrors.photos && (
                      <div className="p-2 rounded-lg bg-red-100/70 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-[11px] font-medium flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                        <span>{formValidationErrors.photos}</span>
                      </div>
                    )}

                    {/* Angle Guidance Suggestions */}
                    <div className="flex flex-wrap gap-1.5 text-[10px]">
                      <span className="px-2 py-0.5 rounded-md bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300">
                        📐 Angle 1: Overall console / controller
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300">
                        📐 Angle 2: Damaged port / fault area
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300">
                        📐 Angle 3: Model & serial sticker
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300">
                        📐 Angle 4-5: Cords / TV display screen
                      </span>
                    </div>

                    {/* Hidden file input */}
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handlePhotoSelect}
                      className="hidden"
                    />

                    {/* Photo Previews Grid */}
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 pt-1">
                      {photoPreviews.map((url, idx) => (
                        <div
                          key={idx}
                          className="relative group aspect-square rounded-xl overflow-hidden border-2 border-blue-500/50 dark:border-blue-400/50 bg-gray-100 dark:bg-gray-800 shadow-xs"
                        >
                          <img
                            src={url}
                            alt={`Device Angle ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-1 text-[9px] text-white font-semibold text-center truncate">
                            Angle {idx + 1}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(idx)}
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center opacity-90 hover:opacity-100 transition-opacity cursor-pointer shadow-sm"
                            title="Remove photo"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}

                      {/* Add photo button if < 5 */}
                      {selectedPhotos.length < 5 && (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="aspect-square rounded-xl border-2 border-dashed border-blue-400 dark:border-blue-600/70 hover:border-blue-600 dark:hover:border-blue-400 bg-white/70 dark:bg-[#161f30]/60 hover:bg-blue-50/50 dark:hover:bg-blue-950/40 flex flex-col items-center justify-center gap-1 text-blue-600 dark:text-blue-400 transition-all cursor-pointer p-1"
                        >
                          <UploadCloud className="w-5 h-5" />
                          <span className="text-[10px] font-bold">
                            {selectedPhotos.length === 0 ? 'Upload Photos' : 'Add Angle'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-[#374151] dark:text-gray-300 mb-1">
                        Preferred Pickup Date
                      </label>
                      <input
                        type="date"
                        value={formData.preferredDate}
                        onChange={(e) => setFormData({ ...formData, preferredDate: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5e7eb] dark:border-[#2d3748] bg-[#f9fafb] dark:bg-[#161f30] text-[#111827] dark:text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#374151] dark:text-gray-300 mb-1">
                        Preferred Pickup Slot
                      </label>
                      <select
                        value={formData.preferredTimeSlot}
                        onChange={(e) => setFormData({ ...formData, preferredTimeSlot: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5e7eb] dark:border-[#2d3748] bg-[#f9fafb] dark:bg-[#161f30] text-[#111827] dark:text-white focus:outline-none focus:border-blue-500"
                      >
                        <option value="morning">Morning (10 AM - 1 PM)</option>
                        <option value="afternoon">Afternoon (1 PM - 5 PM)</option>
                        <option value="evening">Evening (5 PM - 8 PM)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-[#374151] dark:text-gray-300 mb-1">
                        Console Serial / Model No. (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. CFI-1108A / 03-274..."
                        value={formData.consoleSerial}
                        onChange={(e) => setFormData({ ...formData, consoleSerial: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5e7eb] dark:border-[#2d3748] bg-[#f9fafb] dark:bg-[#161f30] text-[#111827] dark:text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#374151] dark:text-gray-300 mb-1">
                        Included Items With Package
                      </label>
                      <select
                        value={formData.includedItems}
                        onChange={(e) => setFormData({ ...formData, includedItems: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-xl border border-[#e5e7eb] dark:border-[#2d3748] bg-[#f9fafb] dark:bg-[#161f30] text-[#111827] dark:text-white focus:outline-none focus:border-blue-500"
                      >
                        <option value="console-only">Console / Controller Only (Recommended)</option>
                        <option value="console-power">Console + Power Cable</option>
                        <option value="console-all">Console + Power Cable + HDMI Cable</option>
                        <option value="with-controller">Console + Controller (Need controller check)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#374151] dark:text-gray-300 mb-1">
                      Describe Fault Symptoms / Problem Details *
                    </label>
                    <textarea
                      required
                      rows={2}
                      placeholder="e.g. HDMI port has bent pins, TV says No Signal. Turns on with blue light then white light."
                      value={formData.problemDescription}
                      onChange={(e) => setFormData({ ...formData, problemDescription: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#e5e7eb] dark:border-[#2d3748] bg-[#f9fafb] dark:bg-[#161f30] text-[#111827] dark:text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  {/* Upload progress message */}
                  {isUploading && uploadProgress && (
                    <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-xs text-blue-700 dark:text-blue-300 space-y-1.5">
                      <div className="flex items-center justify-between font-semibold">
                        <span className="flex items-center gap-2">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Uploading photo {uploadProgress.current} of {uploadProgress.total}...
                        </span>
                        <span>{uploadProgress.percent}%</span>
                      </div>
                      <div className="w-full bg-blue-200 dark:bg-blue-900 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                          style={{ width: `${uploadProgress.percent}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isUploading}
                      className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-bold py-3.5 px-4 rounded-xl text-sm transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
                    >
                      {isUploading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Uploading Photos & Booking Pickup...</span>
                        </>
                      ) : (
                        <>
                          <Wrench className="w-4 h-4" />
                          <span>Confirm Repair Booking (₹{totalEstimatedCost.toLocaleString('en-IN')})</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="text-center py-4 space-y-4">
                <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-[#111827] dark:text-white">
                    Repair Pickup Scheduled!
                  </h3>
                  <p className="text-xs text-[#6b7280] dark:text-gray-400 mt-1">
                    Service Job ID: <strong className="text-blue-600 dark:text-blue-400">{bookingId}</strong>
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#f8f9fa] dark:bg-[#161f30] border border-[#eaedf0] dark:border-[#2d3748] text-xs text-left space-y-2">
                  <p className="text-[#374151] dark:text-gray-300">
                    • Our logistics team will call / WhatsApp you at <strong>{formData.phone}</strong> to confirm the pickup timing.
                  </p>
                  <p className="text-[#374151] dark:text-gray-300">
                    • Service job confirmation and tracking link sent to <strong>{formData.email}</strong>.
                  </p>
                  <p className="text-[#374151] dark:text-gray-300">
                    • Please send only the console and power cord (no need to send original HDMI or controllers unless they need repair).
                  </p>
                  <p className="text-[#374151] dark:text-gray-300">
                    • 90-Day Warranty applies to all replaced parts and labor.
                  </p>
                </div>

                <button
                  onClick={() => {
                    setIsBookingOpen(false);
                    setBookingSuccess(false);
                  }}
                  className="w-full bg-[#111827] dark:bg-blue-600 text-white font-bold py-3 rounded-xl text-xs cursor-pointer"
                >
                  Done
                </button>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
};
