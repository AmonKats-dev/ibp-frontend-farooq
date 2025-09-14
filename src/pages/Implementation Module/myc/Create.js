import React, { useState, useRef, useEffect } from "react";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import ButtonMui from "../../../components/mui-component/ButtonMui";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import axios from "axios";
import NonContractual from "./NonContractual";

export default function Tabs() {
  const [activeTab, setActiveTab] = useState("contractual");
  const [nestedTab, setNestedTab] = useState("obligation");
  const [formData, setFormData] = useState({
    financing_agreement_title: "",
    annual_appropriations: "",
    approved_payments: "",
    approved_payments_gou: "",
    balance_on_contract_value: "",
    balance_on_contract_value_gou: "",
    arrears: "",
    verified_arrears: "",
    unverified_arrears: "",
    arrears_payment: "",
    arrears_6_months_plus: "",
    arrears_gou: "",
    verified_arrears_gou: "",
    unverified_arrears_gou: "",
    arrears_6_months_plus_gou: "",
    contract_reference_number: "",
    contract_expenditures: "",
    contract_implementation_plan: "",
    contract_name: "",
    contractor_name: "",
    contract_start_date: "",
    contract_end_date: "",
    contract_payment_plan: "",
    contract_status: "",
    contract_terms: "",
    contract_value: "",
    contract_value_gou: "",
    counterpart_requirement_specification: "",
    counterpart_value: "",
    currency: "",
    counterpart_financing_plan: "",
    funding_source: "",
    fy_1_myc: "",
    mtef_ceilings: "",
    non_contractual_commitments: "",
    programme_code: "",
    programme_name: "",
    project_classification: "",
    project_code: "",
    project_end_date: "",
    project_name: "",
    project_start_date: "",
    vote_code: "",
    vote_name: "",
  });
  // State to hold errors for each field.
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });
  const [validationDialog, setValidationDialog] = useState({ open: false, issues: [], field: "" });
  const [typedFlags, setTypedFlags] = useState({
    contract_reference_number: false,
    contract_value: false,
    contract_value_external: false,
    annual_penalty_rate: false,
  });
  const isTabSwitchingRef = useRef(false);

  // Update state on input change and clear errors for the field.
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Remove error when the user starts typing
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
    
    // Validate date relationship when either contract date changes
    if (name === 'contract_start_date' || name === 'contract_end_date') {
      validateDateRelationship(name, value);
    }
    
    // Auto-populate contract values to Contractual Obligations tab
    if (name === 'contract_value') {
      // Update GoU contract value in Contractual Obligations
      setFormData((prev) => ({ ...prev, contract_value_gou: value }));
    }
  };

  // Validate the relationship between start and end dates
  const validateDateRelationship = (changedField, changedValue) => {
    const startDate = changedField === 'contract_start_date' ? changedValue : formData.contract_start_date;
    const endDate = changedField === 'contract_end_date' ? changedValue : formData.contract_end_date;
    
    if (startDate && endDate) {
      const startIndex = fiscalYears.indexOf(startDate);
      const endIndex = fiscalYears.indexOf(endDate);
      
      if (startIndex !== -1 && endIndex !== -1) {
        if (startIndex >= endIndex) {
          // Show validation popup dialog
          const errorMessage = startIndex === endIndex 
            ? "Contract Start Date and Contract End Date cannot be the same"
            : "Contract Start Date must be earlier than Contract End Date";
          
          openValidation("contract_dates", errorMessage);
          
          // Auto clear the invalid field and make it required
          if (changedField === 'contract_start_date') {
            setFormData((prev) => ({ ...prev, contract_start_date: "" }));
            setErrors((prev) => ({ ...prev, contract_start_date: "This field is required" }));
          } else if (changedField === 'contract_end_date') {
            setFormData((prev) => ({ ...prev, contract_end_date: "" }));
            setErrors((prev) => ({ ...prev, contract_end_date: "This field is required" }));
          }
        } else {
          // Clear any existing date relationship errors
          setErrors((prev) => ({
            ...prev,
            contract_start_date: prev.contract_start_date === "Contract Start Date must be earlier than Contract End Date" ? "" : prev.contract_start_date,
            contract_end_date: prev.contract_end_date === "Contract End Date must be later than Contract Start Date" ? "" : prev.contract_end_date
          }));
        }
      }
    }
  };

  // Validate that all fields are filled. Returns an object with errors.
  const validate = () => {
    const newErrors = {};
    Object.keys(formData).forEach((field) => {
      if (!formData[field]) {
        newErrors[field] = "This field is required";
      }
    });


    return newErrors;
  };

  // Submit form data via POST request.
  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = validate();

    // Additional client validations
    const issues = [];
    
    // Validate that Contract Start Date is before Contract End Date
    if (formData.contract_start_date && formData.contract_end_date) {
      const startIndex = fiscalYears.indexOf(formData.contract_start_date);
      const endIndex = fiscalYears.indexOf(formData.contract_end_date);
      
      if (startIndex !== -1 && endIndex !== -1 && startIndex >= endIndex) {
        const errorMessage = startIndex === endIndex 
          ? "Contract Start Date and Contract End Date cannot be the same"
          : "Contract Start Date must be earlier than Contract End Date";
        
        issues.push(errorMessage);
        
        // Clear both date fields and make them required
        setFormData((prev) => ({ 
          ...prev, 
          contract_start_date: "", 
          contract_end_date: "" 
        }));
        setErrors((prev) => ({ 
          ...prev, 
          contract_start_date: "This field is required",
          contract_end_date: "This field is required"
        }));
      }
    }
    
    // Contract reference strict pattern
    if (formData.contract_reference_number && !CONTRACT_REF_REGEX.test(formData.contract_reference_number)) {
      issues.push("Contract Reference Number must match e.g. PPDA/CONS/2023-2024/00004");
    }
    // Numbers-only fields checks
    const gouDigits = (formData.contract_value || "").toString().replace(/\D/g, "");
    const externalDigits = (contractValueExternal || "").toString().replace(/\D/g, "");
    const rateDigits = (annualPenaltyRate || "").toString().replace(/\D/g, "");
    if ((formData.contract_value || "") && gouDigits !== (formData.contract_value || "").toString().replace(/\D/g, "")) {
      issues.push("Contract Value GOU must contain digits only");
    }
    if (contractValueExternal && externalDigits !== contractValueExternal) {
      issues.push("Contract Value External must contain digits only");
    }
    if (annualPenaltyRate && rateDigits !== annualPenaltyRate) {
      issues.push("Annual Penalty Interest Rate must contain digits only");
    }

    if (Object.keys(newErrors).length > 0 || issues.length > 0) {
      setErrors(newErrors);
      setValidationDialog({ open: true, issues });
      return;
    }

    // Clear errors if validation passes.
    setErrors({});
    setIsSubmitting(true);

    // Convert number fields appropriately.
    const payload = {
      ...formData,
      annual_appropriations: Number(formData.annual_appropriations),
      approved_payments: Number(formData.approved_payments),
      approved_payments_gou: Number(formData.approved_payments_gou),
      balance_on_contract_value: Number(formData.balance_on_contract_value),
      balance_on_contract_value_gou: Number(formData.balance_on_contract_value_gou),
      arrears: Number(formData.arrears),
      verified_arrears: Number(formData.verified_arrears),
      unverified_arrears: Number(formData.unverified_arrears),
      arrears_payment: Number(formData.arrears_payment),
      arrears_6_months_plus: Number(formData.arrears_6_months_plus),
      arrears_gou: Number(formData.arrears_gou),
      verified_arrears_gou: Number(formData.verified_arrears_gou),
      unverified_arrears_gou: Number(formData.unverified_arrears_gou),
      arrears_6_months_plus_gou: Number(formData.arrears_6_months_plus_gou),
      contract_expenditures: Number(formData.contract_expenditures),
      contract_value: Number(formData.contract_value),
      contract_value_gou: Number(formData.contract_value_gou),
      counterpart_value: Number(formData.counterpart_value),
      fy_1_myc: Number(formData.fy_1_myc),
      mtef_ceilings: Number(formData.mtef_ceilings),
    };

    try {
      const response = await axios.post(
        "https://farooqa.pythonanywhere.com/add_myc/multi_year_commitment",
        {
          ...payload,
          contract_value: Number((payload.contract_value || 0).toString().replace(/\D/g, "")),
          // contract_value_external and annual_penalty_rate are UI-only here; include if API expects them
        }
      );
      console.log("Response:", response.data);
      setSnackbar({ open: true, message: "MYC saved successfully.", severity: "success" });
      // Optional: reset a subset of fields
      // setFormData((prev) => ({ ...prev, approved_payments: "", verified_arrears: "", unverified_arrears: "" }));
    } catch (error) {
      console.error("Error posting data:", error);
      setSnackbar({ open: true, message: "Failed to save. Please try again.", severity: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseSnackbar = () => setSnackbar((s) => ({ ...s, open: false }));
  const handleCloseValidationDialog = () => setValidationDialog({ open: false, issues: [], field: "" });

  // Tab switching functions that close validation dialogs
  const handleActiveTabChange = (tab) => {
    isTabSwitchingRef.current = true;
    setActiveTab(tab);
    setValidationDialog({ open: false, issues: [], field: "" });
    setErrors({});
    setTypedFlags({
      contract_reference_number: false,
      contract_value: false,
      contract_value_external: false,
      annual_penalty_rate: false,
    });
    // Reset the flag after a longer delay to ensure all async operations complete
    setTimeout(() => {
      isTabSwitchingRef.current = false;
    }, 500);
  };

  const handleNestedTabChange = (tab) => {
    isTabSwitchingRef.current = true;
    setNestedTab(tab);
    setValidationDialog({ open: false, issues: [], field: "" });
    setErrors({});
    setTypedFlags({
      contract_reference_number: false,
      contract_value: false,
      contract_value_external: false,
      annual_penalty_rate: false,
    });
    // Reset the flag after a longer delay to ensure all async operations complete
    setTimeout(() => {
      isTabSwitchingRef.current = false;
    }, 500);
  };

  const openValidation = (field, msg) => {
    // Don't show validation popups when switching tabs
    if (isTabSwitchingRef.current) return;
    
    // Prevent duplicate popups for the same field while one is open
    setValidationDialog((prev) => {
      if (prev.open && prev.field === field) return prev;
      return { open: true, issues: [msg], field };
    });
  };

  const handleGouBlur = () => {
    if (isTabSwitchingRef.current) return;
    const raw = (formData.contract_value || "").toString();
    const digits = raw.replace(/\D/g, "");
    if (typedFlags.contract_value && !digits) {
      openValidation("contract_value", "Contract Value GOU (UGX) must be a number");
    }
  };

  const handleExternalBlur = () => {
    if (isTabSwitchingRef.current) return;
    const digits = (contractValueExternal || "").replace(/\D/g, "");
    if (typedFlags.contract_value_external && !digits) {
      openValidation("contract_value_external", "Contract Value External (UGX) must be a number");
    }
  };

  const handleRateBlur = () => {
    if (isTabSwitchingRef.current) return;
    const digits = (annualPenaltyRate || "").replace(/\D/g, "");
    if (typedFlags.annual_penalty_rate && !digits) {
      openValidation("annual_penalty_rate", "Annual Penalty Interest Rate (%) must be a number");
    }
  };

  // Helpers for numeric-only inputs and formatting
  const formatWithCommas = (value) => {
    // Convert to string and handle different data types
    const stringValue = String(value || "");
    const digitsOnly = stringValue.replace(/\D/g, "");
    return digitsOnly.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  // Contract reference number format: ABC/DEF/2023-2024/00004
  const CONTRACT_REF_REGEX = /^[A-Z]+\/[A-Z]+\/\d{4}-\d{4}\/\d{5}$/;
  const handleContractRefChange = (e) => {
    // Allow only letters, digits, slash and hyphen; force uppercase
    const raw = (e.target.value || "").toUpperCase();
    const sanitized = raw.replace(/[^A-Z0-9\/-]/g, "");
    setFormData((prev) => ({ ...prev, contract_reference_number: sanitized }));
    setTypedFlags((prev) => ({ ...prev, contract_reference_number: true }));
    if (errors.contract_reference_number) {
      setErrors((prev) => ({ ...prev, contract_reference_number: "" }));
    }
  };
  const handleContractRefBlur = () => {
    if (isTabSwitchingRef.current) return;
    const value = formData.contract_reference_number || "";
    if (typedFlags.contract_reference_number && value && !CONTRACT_REF_REGEX.test(value)) {
      setErrors((prev) => ({ ...prev, contract_reference_number: "invalid" }));
      openValidation("contract_reference_number", "Contract Reference Number must match e.g. PPDA/CONS/2023-2024/00004");
    }
  };

  const handleCurrencyChange = (name) => (e) => {
    const raw = e.target.value || "";
    setTypedFlags((prev) => ({ ...prev, [name]: true }));
    // If any non-digit and non-comma char is typed, alert immediately
    if (/[^0-9,]/.test(raw)) {
      if (name === "contract_value") {
        openValidation("contract_value", "Contract Value GOU (UGX) must contain digits only");
      } else if (name === "contract_value_external") {
        openValidation("contract_value_external", "Contract Value External (UGX) must contain digits only");
      }
    }
    const digitsOnly = raw.replace(/\D/g, "");
    if (name === "contract_value") {
      setFormData((prev) => ({ ...prev, contract_value: digitsOnly, contract_value_gou: digitsOnly }));
      if (errors.contract_value) setErrors((prev) => ({ ...prev, contract_value: "" }));
    } else if (name === "contract_value_external") {
      setContractValueExternal(digitsOnly);
    }
  };

  const handlePercentChange = (e) => {
    const raw = e.target.value || "";
    setTypedFlags((prev) => ({ ...prev, annual_penalty_rate: true }));
    if (/[^0-9]/.test(raw)) {
      openValidation("annual_penalty_rate", "Annual Penalty Interest Rate (%) must contain digits only");
    }
    const digitsOnly = raw.replace(/[^0-9]/g, "");
    if (digitsOnly.length > 3) {
      openValidation("annual_penalty_rate", "Annual Penalty Interest Rate (%) must be at most 3 digits");
    }
    setAnnualPenaltyRate(digitsOnly.slice(0, 3));
  };

  // Handler for numeric-only inputs in arrears fields
  const handleArrearsChange = (name) => (e) => {
    const raw = e.target.value || "";
    setTypedFlags((prev) => ({ ...prev, [name]: true }));
    // If any non-digit and non-comma char is typed, alert immediately
    if (/[^0-9,]/.test(raw)) {
      openValidation(name, `${name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} must contain digits only`);
    }
    const digitsOnly = raw.replace(/\D/g, "");
    setFormData((prev) => ({ ...prev, [name]: digitsOnly }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  // Local UI state for fields not part of payload
  const [contractValueExternal, setContractValueExternal] = useState("");
  const [annualPenaltyRate, setAnnualPenaltyRate] = useState("");

  // Dynamic FY headers and values for External/GoU pipeline table
  const [fyHeaders, setFyHeaders] = useState([]);
  const [pipelineExternal, setPipelineExternal] = useState({});
  const [pipelineGoU, setPipelineGoU] = useState({});

  // Visual widening for Contract Name on focus
  const contractNameFocusSx = {
    '& .MuiOutlinedInput-root': {
      transition: 'transform 0.2s ease, box-shadow 0.2s ease',
      transformOrigin: 'left center',
      '&.Mui-focused': {
        transform: 'scaleX(1.8)',
        zIndex: 6,
        boxShadow: 3,
        backgroundColor: '#fff'
      }
    },
    '& .MuiOutlinedInput-input': { fontFamily: 'inherit', fontWeight: 'normal' }
  };

  // Combined fiscal years: FY2016/17 to FY2034/35 (19 years total)
  const fiscalYears = Array.from({ length: 19 }, (_, i) => {
    const start = 2016 + i; // Start from 2016 and go forward to 2034
    const endShort = ((start + 1) % 100).toString().padStart(2, '0');
    return `FY${start}/${endShort}`;
  });

  // Function to get the previous fiscal year
  const getPreviousFiscalYear = (currentFy) => {
    if (!currentFy) return "";
    const currentIndex = fiscalYears.indexOf(currentFy);
    if (currentIndex <= 0) return "";
    return fiscalYears[currentIndex - 1];
  };

  // Get the previous fiscal year for the header
  const previousFy = getPreviousFiscalYear(formData.contract_start_date);

  // Calculate balance for External row: Contract Value External - Sum of External distributions
  const calculateExternalBalance = () => {
    const contractValueExternalNum = Number(contractValueExternal || 0);
    const totalDistributions = Object.values(pipelineExternal).reduce((sum, val) => sum + Number(val || 0), 0);
    const balance = contractValueExternalNum - totalDistributions;
    return balance >= 0 ? balance : 0; // Don't show negative balance
  };

  // Calculate balance for GoU row: Contract Value GoU - Sum of GoU distributions
  const calculateGoUBalance = () => {
    const contractValueGoUNum = Number(formData.contract_value_gou || 0);
    const totalDistributions = Object.values(pipelineGoU).reduce((sum, val) => sum + Number(val || 0), 0);
    const balance = contractValueGoUNum - totalDistributions;
    return balance >= 0 ? balance : 0; // Don't show negative balance
  };

  // Clear validation when tabs change
  useEffect(() => {
    setValidationDialog({ open: false, issues: [], field: "" });
    setErrors({});
  }, [activeTab, nestedTab]);

  // Force re-render when pipeline values change to update balance calculations
  useEffect(() => {
    // This will trigger re-renders of the balance fields when pipeline values change
    // The calculateExternalBalance and calculateGoUBalance functions will be called during render
  }, [pipelineExternal, pipelineGoU, contractValueExternal, formData.contract_value_gou]);

  // Distribute contract values across fiscal years
  const distributeContractValues = () => {
    if (fyHeaders.length === 0) return;

    const contractValueExternalNum = Number(contractValueExternal || 0);
    const contractValueGoUNum = Number(formData.contract_value_gou || 0);
    
    // Distribute External value equally across fiscal years
    const externalPerYear = Math.floor(contractValueExternalNum / fyHeaders.length);
    const externalRemainder = contractValueExternalNum % fyHeaders.length;
    
    const newPipelineExternal = {};
    fyHeaders.forEach((fy, index) => {
      newPipelineExternal[fy] = (externalPerYear + (index < externalRemainder ? 1 : 0)).toString();
    });
    setPipelineExternal(newPipelineExternal);
    
    // Distribute GoU value equally across fiscal years
    const gouPerYear = Math.floor(contractValueGoUNum / fyHeaders.length);
    const gouRemainder = contractValueGoUNum % fyHeaders.length;
    
    const newPipelineGoU = {};
    fyHeaders.forEach((fy, index) => {
      newPipelineGoU[fy] = (gouPerYear + (index < gouRemainder ? 1 : 0)).toString();
    });
    setPipelineGoU(newPipelineGoU);
  };

  // Distribute contract values when they change or fiscal years change
  useEffect(() => {
    if (fyHeaders.length > 0 && (contractValueExternal || formData.contract_value_gou)) {
      distributeContractValues();
    }
  }, [contractValueExternal, formData.contract_value_gou, fyHeaders]);

  React.useEffect(() => {
    const startFy = formData.contract_start_date;
    const endFy = formData.contract_end_date;
    const startIdx = fiscalYears.indexOf(startFy);
    const endIdx = fiscalYears.indexOf(endFy);
    if (startIdx !== -1 && endIdx !== -1 && endIdx >= startIdx) {
      const hdrs = fiscalYears.slice(startIdx, endIdx + 1);
      setFyHeaders(hdrs);
      // Initialize missing keys
      setPipelineExternal((prev) => {
        const next = { ...prev };
        hdrs.forEach((fy) => { if (next[fy] === undefined) next[fy] = ""; });
        return next;
      });
      setPipelineGoU((prev) => {
        const next = { ...prev };
        hdrs.forEach((fy) => { if (next[fy] === undefined) next[fy] = ""; });
        return next;
      });
    } else {
      setFyHeaders([]);
    }
  }, [formData.contract_start_date, formData.contract_end_date]);

  const handlePipelineChange = (source, fy) => (e) => {
    const raw = e.target.value || "";
    if (/[^0-9,]/.test(raw)) {
      openValidation(source === 'external' ? 'pipeline_external' : 'pipeline_gou', 'Amounts must contain digits only');
    }
    const digits = raw.replace(/\D/g, "");
    if (source === 'external') setPipelineExternal((prev) => ({ ...prev, [fy]: digits }));
    else setPipelineGoU((prev) => ({ ...prev, [fy]: digits }));
  };

  return (
    <div>
      <div className="flex border-b overflow-auto whitespace-nowrap text-sm">
        <button
          className={`py-3 px-4 uppercase ${
            activeTab === "contractual"
              ? "border-b-2 border-[#ffd977]"
              : "text-gray-500"
          }`}
          onClick={() => handleActiveTabChange("contractual")}
        >
          Contractual
        </button>
        <button
          className={`py-3 px-4 uppercase ${
            activeTab === "non_contractual"
              ? "border-b-2 border-[#ffd977]"
              : "text-gray-500"
          }`}
          onClick={() => handleActiveTabChange("non_contractual")}
        >
          Non-Contractual
        </button>
        <button
          className={`py-3 px-4 uppercase ${
            activeTab === "counterpart"
              ? "border-b-2 border-[#ffd977]"
              : "text-gray-500"
          }`}
          onClick={() => handleActiveTabChange("counterpart")}
        >
          Counterpart
        </button>
        <button
          className={`py-3 px-4 uppercase ${
            activeTab === "add_myc_info"
              ? "border-b-2 border-[#ffd977]"
              : "text-gray-500"
          }`}
          onClick={() => handleActiveTabChange("add_myc_info")}
        >
          Additional Myc Information
        </button>
      </div>
      <div>
        {activeTab === "contractual" ? (
          <form onSubmit={handleSubmit}>
            <div className="text-sm">
              <div className="p-4">
                <TableContainer
                  className="shadow-sm"
                  component={Paper}
                  sx={{ boxShadow: "none" }}
                >
                  <Table sx={{ minWidth: 650 }} aria-label="simple table">
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ padding: 1, width: "25%" }}>Contract Reference Number</TableCell>
                        <TableCell sx={{ padding: 1, width: "25%" }}>Contract Name</TableCell>
                        <TableCell sx={{ padding: 1, width: "25%" }}>Name of Contractor</TableCell>
                        <TableCell sx={{ padding: 1, width: "25%" }}>Contract Start Date (FY)</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      <TableRow>
                        {/* Contract Reference Number */}
                        <TableCell sx={{ padding: 1, width: "15%" }}>
                          <TextField
                            name="contract_reference_number"
                            value={formData.contract_reference_number}
                            onChange={handleContractRefChange}
                            onBlur={handleContractRefBlur}
                            error={Boolean(errors.contract_reference_number)}
                            helperText=""
                            placeholder="e.g. PPDA/CONS/2023-2024/00004"
                            sx={{ '& input': { fontFamily: 'inherit' }, '& input::placeholder': { fontFamily: 'inherit', fontStyle: 'italic', opacity: 0.7, fontSize: '0.8rem' } }}
                            size="small"
                            fullWidth
                            disabled={isSubmitting}
                          />
                        </TableCell>
                        {/* Contract Name */}
                        <TableCell sx={{ padding: 1, width: "25%", overflow: 'visible' }}>
                          <TextField
                            name="contract_name"
                            value={formData.contract_name}
                            onChange={handleChange}
                            error={Boolean(errors.contract_name)}
                            helperText=""
                            size="small"
                            fullWidth
                            disabled={isSubmitting}
                          />
                        </TableCell>
                        {/* Name of Contractor */}
                        <TableCell sx={{ padding: 1, width: "25%" }}>
                          <TextField
                            name="contractor_name"
                            value={formData.contractor_name}
                            onChange={handleChange}
                            error={Boolean(errors.contractor_name)}
                            helperText=""
                            fullWidth
                            variant="outlined"
                            size="small"
                            disabled={isSubmitting}
                            sx={{ '& .MuiOutlinedInput-input': { fontFamily: 'inherit' } }}
                          />
                        </TableCell>
                        {/* Contract Start Date */}
                        <TableCell sx={{ padding: 1, width: "10%" }}>
                          <Select
                            name="contract_start_date"
                            type="date"
                            value={formData.contract_start_date}
                            onChange={handleChange}
                            error={Boolean(errors.contract_start_date)}
                            slotProps={{ inputLabel: { shrink: true } }}
                            size="small"
                            fullWidth
                            // defaultValue="FY2026/27"
                            disabled={isSubmitting}
                          >
                            {fiscalYears.map((fy) => (
                              <MenuItem key={fy} value={fy}>{fy}</MenuItem>
                            ))}
                          </Select>
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>
              </div>
              {/* Secondary row: right-side labels and their fields, aligned above tabs */}
              <div className="p-4 pt-0">
                <TableContainer className="shadow-sm" component={Paper} sx={{ boxShadow: "none" }}>
                  <Table size="small" sx={{ minWidth: 650 }} aria-label="secondary fields table">
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ padding: 1, width: "15%" }}>Contract End Date (FY)</TableCell>
                        <TableCell sx={{ padding: 1, width: "20%" }}>Contract Value GOU (UGX)</TableCell>
                        <TableCell sx={{ padding: 1, width: "20%" }}>Contract Value External (UGX)</TableCell>
                        <TableCell sx={{ padding: 1, width: "20%" }}>Annual Penalty Interest Rate (%)</TableCell>
                        <TableCell sx={{ padding: 1, width: "15%" }}>Contract Status</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      <TableRow>
                        <TableCell sx={{ padding: 1 }}>
                          <Select
                            name="contract_end_date"
                            type="date"
                            value={formData.contract_end_date}
                            onChange={handleChange}
                            error={Boolean(errors.contract_end_date)}
                            slotProps={{ inputLabel: { shrink: true } }}
                            size="small"
                            fullWidth
                            defaultValue="FY2025/26"
                            disabled={isSubmitting}
                          >
                            {fiscalYears.map((fy) => (
                              <MenuItem key={fy} value={fy}>{fy}</MenuItem>
                            ))}
                          </Select>
                        </TableCell>
                        <TableCell sx={{ padding: 1 }}>
                          <TextField
                            name="contract_value"
                            inputMode="numeric"
                            value={formatWithCommas(formData.contract_value)}
                            onChange={handleCurrencyChange("contract_value")}
                            onBlur={handleGouBlur}
                            error={Boolean(errors.contract_value)}
                            helperText=""
                            size="small"
                            fullWidth
                            disabled={isSubmitting}
                          />
                        </TableCell>
                        <TableCell sx={{ padding: 1 }}>
                          <TextField
                            name="contract_value_external"
                            inputMode="numeric"
                            value={formatWithCommas(contractValueExternal)}
                            onChange={handleCurrencyChange("contract_value_external")}
                            onBlur={handleExternalBlur}
                            error={Boolean(errors.contract_value_external)}
                            helperText=""
                            size="small"
                            fullWidth
                            disabled={isSubmitting}
                          />
                        </TableCell>
                        <TableCell sx={{ padding: 1 }}>
                          <TextField
                            name="annual_penalty_rate"
                            inputMode="numeric"
                            value={annualPenaltyRate}
                            onChange={handlePercentChange}
                            onBlur={handleRateBlur}
                            inputProps={{ maxLength: 3 }}
                            error={Boolean(errors.annual_penalty_rate)}
                            helperText=""
                            size="small"
                            fullWidth
                            disabled={isSubmitting}
                          />
                        </TableCell>
                        <TableCell sx={{ padding: 1 }}>
                          <Select
                            name="contract_status"
                            value={formData.contract_status}
                            onChange={handleChange}
                            error={Boolean(errors.contract_status)}
                            
                            size="small"
                            fullWidth
                            defaultValue="Ongoing"
                            disabled={isSubmitting}
                          >
                            <MenuItem value="Ongoing">Ongoing</MenuItem>
                            <MenuItem value="Halted">Halted</MenuItem>
                            <MenuItem value="Terminated">Terminated</MenuItem>
                            <MenuItem value="Defects Liability">Defects Liability</MenuItem>
                            <MenuItem value="Completed">Completed</MenuItem>
                          </Select>
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>
              </div>
              {/* Dynamic FY pipeline table based on selected dates */}
              {fyHeaders.length > 0 && (
                <div className="p-4 pt-0">
                  <TableContainer className="shadow-sm" component={Paper} sx={{ boxShadow: "none" }}>
                    <Table size="small" sx={{ minWidth: 650 }} aria-label="dynamic pipeline table">
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ padding: 1, width: "15%" }}>Funding Source</TableCell>
                          {fyHeaders.map((fy) => (
                            <TableCell key={fy} sx={{ padding: 1 }}>{fy} (UGX)</TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {/* External row */}
                        <TableRow>
                          <TableCell sx={{ padding: 1 }}>
                            <TextField fullWidth size="small" value="External" InputProps={{ readOnly: true }} sx={{ backgroundColor: '#f4f4f4' }} />
                          </TableCell>
                          {fyHeaders.map((fy) => (
                            <TableCell key={`ext-${fy}`} sx={{ padding: 1 }}>
                              <TextField
                                size="small"
                                fullWidth
                                inputMode="numeric"
                                value={formatWithCommas(pipelineExternal[fy] || "")}
                                onChange={handlePipelineChange('external', fy)}
                              />
                            </TableCell>
                          ))}
                        </TableRow>
                        {/* GoU row */}
                        <TableRow>
                          <TableCell sx={{ padding: 1 }}>
                            <TextField fullWidth size="small" value="GoU" InputProps={{ readOnly: true }} sx={{ backgroundColor: '#f4f4f4' }} />
                          </TableCell>
                          {fyHeaders.map((fy) => (
                            <TableCell key={`gou-${fy}`} sx={{ padding: 1 }}>
                              <TextField
                                size="small"
                                fullWidth
                                inputMode="numeric"
                                value={formatWithCommas(pipelineGoU[fy] || "")}
                                onChange={handlePipelineChange('gou', fy)}
                              />
                            </TableCell>
                          ))}
                        </TableRow>
                      </TableBody>
                    </Table>
                  </TableContainer>
                </div>
              )}
              <div className="flex border-b">
                <button
                  className={`py-3 px-4 uppercase ${
                    nestedTab === "obligation"
                      ? "border-b-2 border-[#ffd977]"
                      : "text-gray-500"
                  }`}
                  onClick={() => handleNestedTabChange("obligation")}
                >
                  Contractual Obligation
                </button>
                <button
                  className={`py-3 px-4 uppercase ${
                    nestedTab === "arrears"
                      ? "border-b-2 border-[#ffd977]"
                      : "text-gray-500"
                  }`}
                  onClick={() => handleNestedTabChange("arrears")}
                >
                  Arrears
                </button>
                <button
                  className={`py-3 px-4 uppercase ${
                    nestedTab === "procurement"
                      ? "border-b-2 border-[#ffd977]"
                      : "text-gray-500"
                  }`}
                  onClick={() => handleNestedTabChange("procurement")}
                >
                  Procurement
                </button>
              </div>
              <div>
                {nestedTab === "obligation" && (
                  <div className="p-4">
                    <TableContainer
                      className="shadow-sm"
                      component={Paper}
                      sx={{ boxShadow: "none" }}
                    >
                      <Table sx={{ minWidth: 650 }} aria-label="simple table">
                        <TableHead>
                          <TableRow>
                            <TableCell sx={{ padding: 1, width: "20%" }}>Contract Reference Number</TableCell>
                            <TableCell sx={{ padding: 1, width: "20%" }}>
                              Funding Source
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "20%" }}>
                              Contract Value (UGX)
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "20%" }}>
                              Approved contract payments ending{previousFy ? ` ${previousFy}` : ""} (UGX)
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "20%" }}>
                              Balance on Contract Value (UGX)
                            </TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          <TableRow>
                            <TableCell sx={{ padding: 1, width: "20%", borderBottom: 0 }}>
                              <TextField
                                fullWidth
                                variant="outlined"
                                value={formData.contract_reference_number}
                                sx={{ backgroundColor: "#f4f4f4" }}
                                size="small"
                                disabled
                                aria-readonly
                                InputProps={{ readOnly: true }}
                              />
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "20%", borderBottom: 0 }}>
                              <TextField
                                fullWidth
                                variant="outlined"
                                size="small"
                                value={"External"}
                                disabled
                                aria-readonly
                                sx={{ backgroundColor: "#f4f4f4" }}
                                InputProps={{ readOnly: true }}
                              />
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "20%", borderBottom: 0 }}>
                              <TextField
                                fullWidth
                                variant="outlined"
                                size="small"
                                aria-readonly
                                disabled
                                value={formatWithCommas(contractValueExternal)}
                                sx={{ backgroundColor: "#f4f4f4" }}
                                InputProps={{ readOnly: true }}
                              />
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "20%", borderBottom: 0 }}>
                              <TextField
                                name="approved_payments"
                                inputMode="numeric"
                                value={formatWithCommas(formData.approved_payments)}
                                onChange={handleArrearsChange("approved_payments")}
                                error={Boolean(errors.approved_payments)}
                                helperText=""
                                size="small"
                                fullWidth
                                disabled={isSubmitting}
                              />
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "20%", borderBottom: 0 }}>
                              <TextField
                                fullWidth
                                variant="outlined"
                                size="small"
                                value={formatWithCommas(calculateExternalBalance())}
                                sx={{ backgroundColor: "#f4f4f4" }}
                                InputProps={{ readOnly: true }}
                                disabled
                              />
                            </TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell sx={{ padding: 1, width: "20%" }}>
                              <TextField
                                fullWidth
                                variant="outlined"
                                size="small"
                                aria-readonly
                                disabled
                                value={formData.contract_reference_number}
                                sx={{ backgroundColor: "#f4f4f4" }}
                                InputProps={{ readOnly: true }}
                              />
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "20%" }}>
                              <TextField
                                fullWidth
                                variant="outlined"
                                size="small"
                                aria-readonly
                                disabled
                                value={"GoU"}
                                sx={{ backgroundColor: "#f4f4f4" }}
                                InputProps={{ readOnly: true }}
                              />
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "20%" }}>
                              <TextField
                                fullWidth
                                variant="outlined"
                                size="small"
                                aria-readonly
                                disabled
                                value={formatWithCommas(formData.contract_value_gou)}
                                sx={{ backgroundColor: "#f4f4f4" }}
                                InputProps={{ readOnly: true }}
                              />
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "20%" }}>
                              <TextField
                                name="approved_payments_gou"
                                inputMode="numeric"
                                value={formatWithCommas(formData.approved_payments_gou)}
                                onChange={handleArrearsChange("approved_payments_gou")}
                                error={Boolean(errors.approved_payments_gou)}
                                helperText=""
                                size="small"
                                fullWidth
                                disabled={isSubmitting}
                              />
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "20%" }}>
                              <TextField
                                fullWidth
                                variant="outlined"
                                size="small"
                                value={formatWithCommas(calculateGoUBalance())}
                                sx={{ backgroundColor: "#f4f4f4" }}
                                InputProps={{ readOnly: true }}
                                disabled
                              />
                            </TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </div>
                )}
                {nestedTab === "arrears" && (
                  <div className="p-4">
                    {" "}
                    <TableContainer
                      className="shadow-sm"
                      component={Paper}
                      sx={{ boxShadow: "none" }}
                    >
                      <Table sx={{ minWidth: 650 }} aria-label="simple table">
                        <TableHead>
                          <TableRow>
                            <TableCell sx={{ padding: 1, width: "20%" }}>Contract Reference Number</TableCell>
                            <TableCell sx={{ padding: 1, width: "20%" }}>
                              Funding Source
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "20%" }}>
                              Cumulative Arrears ending{previousFy ? ` ${previousFy}` : ""} (UGX)
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "13.333%" }}>
                              Verified Arrears (UGX)
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "13.333%" }}>
                              Un-verified Arrears (UGX)
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "13.333%" }}>
                              Cumulative Arrears Penalty Exposure (UGX)
                            </TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          <TableRow>
                            <TableCell sx={{ padding: 1, width: "20%", borderBottom: 0 }}>
                              <TextField
                                fullWidth
                                variant="outlined"
                                size="small"
                                value={formData.contract_reference_number}
                                sx={{ backgroundColor: "#f4f4f4" }}
                                InputProps={{ readOnly: true }}
                              />
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "20%", borderBottom: 0 }}>
                              <TextField
                                fullWidth
                                variant="outlined"
                                size="small"
                                value={"External"}
                                disabled
                                sx={{ backgroundColor: "#f4f4f4" }}
                                InputProps={{ readOnly: true }}
                              />
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "20%", borderBottom: 0 }}>
                              <TextField
                                name="arrears"
                                inputMode="numeric"
                                value={formatWithCommas(formData.arrears)}
                                onChange={handleArrearsChange("arrears")}
                                error={Boolean(errors.arrears)}
                                helperText=""
                                size="small"
                                fullWidth
                                disabled={isSubmitting}
                              />
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "13.333%", borderBottom: 0 }}>
                              <TextField
                                name="verified_arrears"
                                inputMode="numeric"
                                value={formatWithCommas(formData.verified_arrears)}
                                onChange={handleArrearsChange("verified_arrears")}
                                error={Boolean(errors.verified_arrears)}
                                helperText=""
                                size="small"
                                fullWidth
                                disabled={isSubmitting}
                              />
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "13.333%", borderBottom: 0 }}>
                              <TextField
                                name="unverified_arrears"
                                inputMode="numeric"
                                value={formatWithCommas(formData.unverified_arrears)}
                                onChange={handleArrearsChange("unverified_arrears")}
                                error={Boolean(errors.unverified_arrears)}
                                helperText=""
                                size="small"
                                fullWidth
                                disabled={isSubmitting}
                              />
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "13.333%" }}>
                              <TextField
                                name="arrears_6_months_plus"
                                inputMode="numeric"
                                value={formatWithCommas(formData.arrears_6_months_plus)}
                                onChange={handleArrearsChange("arrears_6_months_plus")}
                                error={Boolean(errors.arrears_6_months_plus)}
                                helperText=""
                                size="small"
                                fullWidth
                                disabled={isSubmitting}
                              />
                            </TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell sx={{ padding: 1, width: "20%" }}>
                              <TextField
                                fullWidth
                                variant="outlined"
                                size="small"
                                value={formData.contract_reference_number}
                                sx={{ backgroundColor: "#f4f4f4" }}
                                InputProps={{ readOnly: true }}
                              />
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "20%" }}>
                              <TextField
                                fullWidth
                                variant="outlined"
                                size="small"
                                aria-readonly
                                disabled
                                value={"GoU"}
                                sx={{ backgroundColor: "#f4f4f4" }}
                                InputProps={{ readOnly: true }}
                              />
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "20%" }}>
                              <TextField
                                name="arrears_gou"
                                inputMode="numeric"
                                value={formatWithCommas(formData.arrears_gou)}
                                onChange={handleArrearsChange("arrears_gou")}
                                error={Boolean(errors.arrears_gou)}
                                helperText=""
                                size="small"
                                fullWidth
                                disabled={isSubmitting}
                              />
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "13.333%" }}>
                              <TextField
                                name="verified_arrears_gou"
                                inputMode="numeric"
                                value={formatWithCommas(formData.verified_arrears_gou)}
                                onChange={handleArrearsChange("verified_arrears_gou")}
                                error={Boolean(errors.verified_arrears_gou)}
                                helperText=""
                                size="small"
                                fullWidth
                                disabled={isSubmitting}
                              />
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "13.333%" }}>
                              <TextField
                                name="unverified_arrears_gou"
                                inputMode="numeric"
                                value={formatWithCommas(formData.unverified_arrears_gou)}
                                onChange={handleArrearsChange("unverified_arrears_gou")}
                                error={Boolean(errors.unverified_arrears_gou)}
                                helperText=""
                                size="small"
                                fullWidth
                                disabled={isSubmitting}
                              />
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "13.333%" }}>
                              <TextField
                                name="arrears_6_months_plus_gou"
                                inputMode="numeric"
                                value={formatWithCommas(formData.arrears_6_months_plus_gou)}
                                onChange={handleArrearsChange("arrears_6_months_plus_gou")}
                                error={Boolean(errors.arrears_6_months_plus_gou)}
                                helperText=""
                                size="small"
                                fullWidth
                                disabled={isSubmitting}
                              />
                            </TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </div>
                )}
                {nestedTab === "procurement" && (
                  <div className="p-4">
                    {" "}
                    <TableContainer
                      className="shadow-sm"
                      component={Paper}
                      sx={{ boxShadow: "none" }}
                    >
                      <Table sx={{ minWidth: 650 }} aria-label="simple table">
                        <TableHead>
                          <TableRow>
                            <TableCell>Procurement Ref. No.</TableCell>
                            <TableCell sx={{ padding: 1, width: "15%" }}>
                              Description of Procurement
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "25%" }}>
                              Category of Procurement
                            </TableCell>
                            <TableCell sx={{ padding: 1 }}>
                              Stage of Procurement
                            </TableCell>
                            <TableCell sx={{ padding: 1 }}>
                              Estimated Contract Value (UGX)
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "15%" }}>
                              Source of Financing
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "15%" }}>
                              Estimated Commencement Date
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "10%" }}>
                              Estimated Contract End Date
                            </TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          <TableRow>
                            <TableCell sx={{ padding: 1 }}>
                              <TextField
                                fullWidth
                                variant="outlined"
                                size="small"
                              />
                            </TableCell>
                            <TableCell align="right" sx={{ padding: 1 }}>
                              <TextField
                                fullWidth
                                variant="outlined"
                                size="small"
                              />
                            </TableCell>
                            <TableCell align="right" sx={{ padding: 1 }}>
                              <Select size="small" fullWidth variant="outlined">
                                <MenuItem value="Works">Works</MenuItem>
                                <MenuItem value="Supplies">Supplies</MenuItem>
                                <MenuItem value="Consultancy">
                                  Consultancy
                                </MenuItem>
                                <MenuItem value="Non-Consultancy-Services">
                                  Non-Consultancy-Services
                                </MenuItem>
                              </Select>
                            </TableCell>
                            <TableCell align="right" sx={{ padding: 1 }}>
                              <Select size="small" fullWidth variant="outlined">
                                <MenuItem value="Initiations">
                                  Initiations
                                </MenuItem>
                                <MenuItem value="Bidding">Bidding</MenuItem>
                                <MenuItem value="Evaluation">
                                  Evaluation
                                </MenuItem>
                                <MenuItem value="Award and Contract Signing">
                                  Award and Contract Signing
                                </MenuItem>
                              </Select>
                            </TableCell>
                            <TableCell align="right" sx={{ padding: 1 }}>
                              <TextField
                                fullWidth
                                variant="outlined"
                                size="small"
                              />
                            </TableCell>
                            <TableCell align="right" sx={{ padding: 1 }}>
                              <Select size="small" fullWidth variant="outlined">
                                <MenuItem value="Government of Uganda">
                                  Government of Uganda
                                </MenuItem>
                                <MenuItem value="External Financing">
                                  External Financing
                                </MenuItem>
                              </Select>
                            </TableCell>
                            <TableCell align="right" sx={{ padding: 1 }}>
                              <Select size="small" fullWidth variant="outlined">
                                <MenuItem value="FY2026/27">FY2026/27</MenuItem>
                                <MenuItem value="FY2025/26">FY2025/26</MenuItem>
                              </Select>
                            </TableCell>
                            <TableCell align="right" sx={{ padding: 1 }}>
                              <Select size="small" fullWidth variant="outlined">
                                <MenuItem value="FY2026/27">FY2026/27</MenuItem>
                                <MenuItem value="FY2025/26">FY2025/26</MenuItem>
                              </Select>
                            </TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                      <h3 className="p-3">Annual pipeline procurement cost</h3>
                      <Table sx={{ minWidth: 650 }} aria-label="simple table">
                        <TableHead>
                          <TableRow>
                            <TableCell>
                              Estimated contract value (UGX)
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "15%" }}>
                              FY2021/22 (UGX)
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "25%" }}>
                              FY2022/23 (UGX)
                            </TableCell>
                            <TableCell sx={{ padding: 1 }}>
                              FY2023/24 (UGX)
                            </TableCell>
                            <TableCell sx={{ padding: 1 }}>
                              FY2024/25 (UGX)
                            </TableCell>
                            <TableCell sx={{ padding: 1, width: "15%" }}>
                              FY2025/26 (UGX)
                            </TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          <TableRow>
                            <TableCell sx={{ padding: 1 }}>
                              <TextField
                                fullWidth
                                variant="outlined"
                                size="small"
                                disabled
                                sx={{ backgroundColor: "#f4f4f4" }}
                              />
                            </TableCell>
                            <TableCell align="right" sx={{ padding: 1 }}>
                              <TextField
                                fullWidth
                                variant="outlined"
                                size="small"
                              />
                            </TableCell>
                            <TableCell align="right" sx={{ padding: 1 }}>
                              <TextField
                                fullWidth
                                variant="outlined"
                                size="small"
                              />
                            </TableCell>
                            <TableCell align="right" sx={{ padding: 1 }}>
                              <TextField
                                fullWidth
                                variant="outlined"
                                size="small"
                              />
                            </TableCell>
                            <TableCell align="right" sx={{ padding: 1 }}>
                              <TextField
                                fullWidth
                                variant="outlined"
                                size="small"
                              />
                            </TableCell>
                            <TableCell align="right" sx={{ padding: 1 }}>
                              <TextField
                                fullWidth
                                variant="outlined"
                                size="small"
                              />
                            </TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </div>
                )}
              </div>
              {/* Duplicate Dynamic FY pipeline table above Submit button */}
              {fyHeaders.length > 0 && (
                <div className="p-4 pt-0">
                  <TableContainer className="shadow-sm" component={Paper} sx={{ boxShadow: "none" }}>
                    <Table size="small" sx={{ minWidth: 650 }} aria-label="dynamic pipeline table">
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ padding: 1, width: "15%" }}>Funding Source</TableCell>
                          {fyHeaders.map((fy) => (
                            <TableCell key={fy} sx={{ padding: 1 }}>{fy} (UGX)</TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {/* External row */}
                        <TableRow>
                          <TableCell sx={{ padding: 1 }}>
                            <TextField fullWidth size="small" value="External" InputProps={{ readOnly: true }} sx={{ backgroundColor: '#f4f4f4' }} />
                          </TableCell>
                          {fyHeaders.map((fy) => (
                            <TableCell key={`ext-${fy}`} sx={{ padding: 1 }}>
                              <TextField
                                size="small"
                                fullWidth
                                inputMode="numeric"
                                value={formatWithCommas(pipelineExternal[fy] || "")}
                                onChange={handlePipelineChange('external', fy)}
                              />
                            </TableCell>
                          ))}
                        </TableRow>
                        {/* GoU row */}
                        <TableRow>
                          <TableCell sx={{ padding: 1 }}>
                            <TextField fullWidth size="small" value="GoU" InputProps={{ readOnly: true }} sx={{ backgroundColor: '#f4f4f4' }} />
                          </TableCell>
                          {fyHeaders.map((fy) => (
                            <TableCell key={`gou-${fy}`} sx={{ padding: 1 }}>
                              <TextField
                                size="small"
                                fullWidth
                                inputMode="numeric"
                                value={formatWithCommas(pipelineGoU[fy] || "")}
                                onChange={handlePipelineChange('gou', fy)}
                              />
                            </TableCell>
                          ))}
                        </TableRow>
                      </TableBody>
                    </Table>
                  </TableContainer>
                </div>
              )}
              <div className="p-4">
                <ButtonMui type="submit" loading={isSubmitting} disabled={isSubmitting}>
                  {isSubmitting ? "Submitting..." : "Submit"}
                </ButtonMui>
              </div>
            </div>
          </form>
        ) : activeTab === "counterpart" ? (
          <div className="p-4">Content for Counterpart</div>
        ) : activeTab === "add_myc_info" ? (
          <div className="p-4">Content for Additional MYC Information</div>
        ) : (
          <div className="p-4">
            <NonContractual />
          </div>
        )}
      </div>
      <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={handleCloseSnackbar} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
      <Dialog open={validationDialog.open} onClose={handleCloseValidationDialog} fullWidth maxWidth="sm">
        <DialogTitle>Validation issues</DialogTitle>
        <DialogContent>
          {validationDialog.issues.length === 0 ? (
            <div>Please correct the highlighted fields.</div>
          ) : (
            <ul style={{ paddingLeft: 16, marginTop: 8 }}>
              {validationDialog.issues.map((msg, idx) => (
                <li key={idx}>{msg}</li>
              ))}
            </ul>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseValidationDialog} autoFocus>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
