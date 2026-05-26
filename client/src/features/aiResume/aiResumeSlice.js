import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import {
  analyzeResume as analyzeResumeApi,
  extractPDFText as extractPDFTextApi,
  generateResumePDF as generateResumePDFApi,
  saveVersion as saveVersionApi,
  fetchVersions as fetchVersionsApi,
  deleteVersion as deleteVersionApi,
} from '../../api/aiResume'

export const analyzeResume = createAsyncThunk('aiResume/analyze', async (payload, { rejectWithValue }) => {
  try {
    return await analyzeResumeApi(payload)
  } catch (e) {
    return rejectWithValue(e.message)
  }
})

export const extractPDFText = createAsyncThunk('aiResume/extractPDFText', async (file, { rejectWithValue }) => {
  try {
    return await extractPDFTextApi(file)
  } catch (e) {
    return rejectWithValue(e.message)
  }
})

export const saveAnalysisVersion = createAsyncThunk('aiResume/saveVersion', async (payload, { rejectWithValue }) => {
  try {
    return await saveVersionApi(payload)
  } catch (e) {
    return rejectWithValue(e.message)
  }
})

export const fetchResumeVersions = createAsyncThunk('aiResume/fetchVersions', async (_, { rejectWithValue }) => {
  try {
    return await fetchVersionsApi()
  } catch (e) {
    return rejectWithValue(e.message)
  }
})

export const deleteResumeVersion = createAsyncThunk('aiResume/deleteVersion', async (id, { rejectWithValue }) => {
  try {
    await deleteVersionApi(id)
    return id
  } catch (e) {
    return rejectWithValue(e.message)
  }
})

export const generatePDF = createAsyncThunk('aiResume/generatePDF', async (payload, { rejectWithValue }) => {
  try {
    return await generateResumePDFApi(payload) // Blob
  } catch (e) {
    return rejectWithValue(e.message)
  }
})

const aiResumeSlice = createSlice({
  name: 'aiResume',
  initialState: {
    jobDescription: '',
    resumeText: '',
    selectedResumeId: null,
    analysis: null,
    isAnalyzing: false,
    isExtracting: false,
    isSaving: false,
    isGeneratingPDF: false,
    pdfError: null,
    versions: [],
    isLoadingVersions: false,
    error: null,
    activeTab: 'upload', // 'upload' | 'saved'
  },
  reducers: {
    setJobDescription(state, a) { state.jobDescription = a.payload ?? '' },
    setResumeText(state, a) { state.resumeText = a.payload ?? '' },
    setSelectedResumeId(state, a) { state.selectedResumeId = a.payload ?? null },
    clearAnalysis(state) { state.analysis = null },
    setActiveTab(state, a) { state.activeTab = a.payload },
  },
  extraReducers: (builder) => {
    builder
      .addCase(analyzeResume.pending, (state) => {
        state.isAnalyzing = true
        state.error = null
        state.analysis = null
      })
      .addCase(analyzeResume.rejected, (state, a) => {
        state.isAnalyzing = false
        state.error = a.payload || 'Analysis failed'
      })
      .addCase(analyzeResume.fulfilled, (state, a) => {
        state.isAnalyzing = false
        state.analysis = a.payload?.data || null
      })
      .addCase(extractPDFText.pending, (state) => {
        state.isExtracting = true
        state.error = null
      })
      .addCase(extractPDFText.rejected, (state, a) => {
        state.isExtracting = false
        state.error = a.payload || 'PDF extraction failed'
      })
      .addCase(extractPDFText.fulfilled, (state, a) => {
        state.isExtracting = false
        state.resumeText = a.payload?.resumeText || ''
      })
      .addCase(saveAnalysisVersion.pending, (state) => {
        state.isSaving = true
        state.error = null
      })
      .addCase(saveAnalysisVersion.rejected, (state, a) => {
        state.isSaving = false
        state.error = a.payload || 'Save failed'
      })
      .addCase(saveAnalysisVersion.fulfilled, (state, a) => {
        state.isSaving = false
        if (a.payload?.data) state.versions.unshift(a.payload.data)
      })
      .addCase(fetchResumeVersions.pending, (state) => {
        state.isLoadingVersions = true
        state.error = null
      })
      .addCase(fetchResumeVersions.rejected, (state, a) => {
        state.isLoadingVersions = false
        state.error = a.payload || 'Failed to load versions'
      })
      .addCase(fetchResumeVersions.fulfilled, (state, a) => {
        state.isLoadingVersions = false
        state.versions = a.payload?.data || []
      })
      .addCase(deleteResumeVersion.fulfilled, (state, a) => {
        state.versions = state.versions.filter((v) => v._id !== a.payload)
      })
      .addCase(generatePDF.pending, (state) => {
        state.isGeneratingPDF = true
        state.pdfError = null
      })
      .addCase(generatePDF.rejected, (state, a) => {
        state.isGeneratingPDF = false
        state.pdfError = a.payload || 'PDF generation failed'
      })
      .addCase(generatePDF.fulfilled, (state) => {
        state.isGeneratingPDF = false
        state.pdfError = null
      })
  },
})

export const {
  setJobDescription,
  setResumeText,
  setSelectedResumeId,
  clearAnalysis,
  setActiveTab,
} = aiResumeSlice.actions

export default aiResumeSlice.reducer

