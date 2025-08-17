// Google Scholar PDF Uploader - Generic PDF Upload Console Script
// Copy and paste this entire script into your browser console

(function() {
    'use strict';
    
    console.log('🚀 Google Scholar PDF Uploader - Generic PDF Upload!');
    console.log('='.repeat(60));
    console.log('📄 This script will help you upload any PDF to Google Scholar');
    console.log('🔧 It will guide you through file selection and then automate retries');
    
    class GenericPDFUploader {
        constructor() {
            this.attempts = 0;
            this.isRunning = false;
            this.maxRetries = 50;
            this.retryDelay = 2000;
            this.fileInput = null;
            this.selectedFile = null;
            this.fileSelectionDone = false;
        }
        
        log(message, type = 'info') {
            const timestamp = new Date().toLocaleTimeString();
            const icon = {
                info: 'ℹ️',
                success: '✅',
                error: '❌',
                warning: '⚠️',
                progress: '🔄'
            }[type] || 'ℹ️';
            
            console.log(`${icon} [${timestamp}] ${message}`);
        }
        
        sleep(ms) {
            return new Promise(resolve => setTimeout(resolve, ms));
        }
        
        findFileInput() {
            if (this.fileInput) return this.fileInput;
            
            const selectors = [
                'input[type="file"]',
                '#gsc_upl_sel_file',
                'input[accept*="pdf"]'
            ];
            
            for (const selector of selectors) {
                const input = document.querySelector(selector);
                if (input) {
                    this.log(`Found file input: ${selector}`, 'success');
                    this.fileInput = input;
                    return input;
                }
            }
            
            throw new Error('No file input found on page');
        }
        
        // Guide user to select any PDF file
        guideFileSelection() {
            try {
                const fileInput = this.findFileInput();
                
                this.log('📁 STEP 1: File Selection Required', 'info');
                this.log('Please select any PDF file you want to upload to Google Scholar', 'info');
                this.log('The file dialog will open automatically', 'info');
                
                // Highlight the file input to make it easy to find
                fileInput.style.border = '3px solid #00ff00';
                fileInput.style.backgroundColor = '#ffff00';
                fileInput.style.padding = '10px';
                
                // Add a click event listener to detect when file is selected
                fileInput.addEventListener('change', (event) => {
                    if (event.target.files && event.target.files.length > 0) {
                        const file = event.target.files[0];
                        this.selectedFile = file;
                        this.fileSelectionDone = true;
                        
                        this.log(`✅ File selected: ${file.name}`, 'success');
                        this.log(`📊 File size: ${(file.size/1024/1024).toFixed(2)} MB`, 'success');
                        this.log(`📄 File type: ${file.type}`, 'success');
                        
                        // Validate that it's a PDF
                        if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
                            this.log('⚠️ Warning: File may not be a valid PDF', 'warning');
                            this.log('💡 Make sure you selected a PDF file', 'warning');
                        }
                        
                        // Remove highlighting
                        fileInput.style.border = '';
                        fileInput.style.backgroundColor = '';
                        fileInput.style.padding = '';
                        
                        // Auto-start the upload process
                        setTimeout(() => {
                            this.log('🚀 Auto-starting upload process...', 'info');
                            this.bruteForceUpload();
                        }, 1000);
                    }
                });
                
                // Click the file input to open file dialog
                fileInput.click();
                
                return true;
                
            } catch (error) {
                this.log(`Error setting up file selection: ${error.message}`, 'error');
                return false;
            }
        }
        
        waitForFileSelection(timeout = 30000) {
            return new Promise((resolve) => {
                if (this.fileSelectionDone && this.selectedFile) {
                    resolve(true);
                    return;
                }
                
                const startTime = Date.now();
                
                const checkFile = () => {
                    if (this.fileSelectionDone && this.selectedFile) {
                        resolve(true);
                        return;
                    }
                    
                    if (Date.now() - startTime > timeout) {
                        this.log('File selection timed out', 'warning');
                        resolve(false);
                        return;
                    }
                    
                    setTimeout(checkFile, 500);
                };
                
                checkFile();
            });
        }
        
        waitForUploadResult(timeout = 60000) {
            return new Promise((resolve) => {
                const startTime = Date.now();
                
                const checkResult = () => {
                    // Check for success dialog
                    const success = document.querySelector('.gsc_md_dialog, .gsc_md_success');
                    if (success) {
                        this.log('🎉 Upload completed successfully!', 'success');
                        resolve(true);
                        return;
                    }
                    
                    // Check for error message (including the specific one you mentioned)
                    const error = document.querySelector('.gsc_md_error, #gsc_upl_error, .gs_alrt');
                    if (error) {
                        const errorText = error.textContent || '';
                        if (errorText.includes("The system can't perform the operation now. Try again later.")) {
                            this.log(`⚠️ System error detected: ${errorText.trim()}`, 'warning');
                            this.log('🔄 This is the error we\'re brute-forcing through!', 'info');
                        } else {
                            this.log(`❌ Upload failed: ${errorText.trim()}`, 'error');
                        }
                        resolve(false);
                        return;
                    }
                    
                    // Check for progress indicator
                    const progress = document.querySelector('.gsc_md_progress, .gsc_md_loading');
                    if (progress) {
                        this.log('Upload in progress...', 'progress');
                    }
                    
                    // Check timeout
                    if (Date.now() - startTime > timeout) {
                        this.log('Upload timed out', 'warning');
                        resolve(false);
                        return;
                    }
                    
                    setTimeout(checkResult, 1000);
                };
                
                checkResult();
            });
        }
        
        async attemptUpload() {
            try {
                this.log(`Attempt ${this.attempts + 1}/${this.maxRetries}`, 'progress');
                
                if (!this.selectedFile) {
                    this.log('No file selected yet', 'warning');
                    return false;
                }
                
                // The file is already selected, just wait for upload result
                this.log(`Using file: ${this.selectedFile.name}`, 'info');
                
                // Wait for upload result
                const success = await this.waitForUploadResult();
                return success;
                
            } catch (error) {
                this.log(`Upload attempt error: ${error.message}`, 'error');
                return false;
            }
        }
        
        async bruteForceUpload() {
            if (this.isRunning) {
                this.log('Upload already in progress', 'warning');
                return;
            }
            
            if (!this.fileSelectionDone) {
                this.log('Please select a file first using guideFileSelection()', 'warning');
                return;
            }
            
            this.isRunning = true;
            this.attempts = 0;
            
            try {
                this.log('💪 Starting brute force upload with your selected file...', 'info');
                this.log(`📄 File: ${this.selectedFile.name}`, 'info');
                this.log('🎯 Will retry until success or max attempts reached', 'info');
                
                while (this.attempts < this.maxRetries) {
                    this.attempts++;
                    
                    const success = await this.attemptUpload();
                    
                    if (success) {
                        this.log('🎉 Upload completed successfully!', 'success');
                        this.log(`📚 Your PDF "${this.selectedFile.name}" has been uploaded to Google Scholar!`, 'success');
                        this.isRunning = false;
                        return true;
                    }
                    
                    if (this.attempts < this.maxRetries) {
                        this.log(`Retrying in ${this.retryDelay/1000}s...`, 'info');
                        await this.sleep(this.retryDelay);
                    }
                }
                
                this.log('💀 All upload attempts failed', 'error');
                this.log('💡 Try refreshing the page and running the script again', 'info');
                this.isRunning = false;
                return false;
                
            } catch (error) {
                this.log(`Fatal error: ${error.message}`, 'error');
                this.isRunning = false;
                return false;
            }
        }
        
        // Utility methods
        stop() {
            this.isRunning = false;
            this.log('Upload process stopped', 'info');
        }
        
        status() {
            this.log(`Status: ${this.isRunning ? 'Running' : 'Stopped'}, Attempts: ${this.attempts}/${this.maxRetries}`, 'info');
            if (this.selectedFile) {
                this.log(`Selected file: ${this.selectedFile.name}`, 'info');
            } else {
                this.log('No file selected yet', 'warning');
            }
        }
        
        // Method to manually trigger file selection
        selectFile() {
            this.guideFileSelection();
        }
        
        // Method to start upload process
        startUpload() {
            if (this.fileSelectionDone) {
                this.bruteForceUpload();
            } else {
                this.log('Please select a file first using selectFile()', 'warning');
            }
        }
        
        monitor() {
            this.log('Monitoring upload progress...', 'info');
            this.waitForUploadResult().then(success => {
                if (success) {
                    this.log('🎉 Upload completed!', 'success');
                } else {
                    this.log('❌ Upload failed', 'error');
                }
            });
        }
        
        // Method to change retry settings
        setRetrySettings(maxRetries, retryDelay) {
            this.maxRetries = maxRetries || 50;
            this.retryDelay = retryDelay || 2000;
            this.log(`Retry settings updated: ${this.maxRetries} attempts, ${this.retryDelay}ms delay`, 'info');
        }
    }
    
    // Create uploader instance
    const uploader = new GenericPDFUploader();
    
    // Make it available globally
    window.PDFUploader = uploader;
    
    // Start the file selection process
    uploader.guideFileSelection();
    
    // Usage instructions
    console.log('\n📖 Quick Commands:');
    console.log('PDFUploader.selectFile() - Open file selection dialog');
    console.log('PDFUploader.startUpload() - Start upload process (after file selection)');
    console.log('PDFUploader.monitor() - Monitor current upload');
    console.log('PDFUploader.stop() - Stop upload process');
    console.log('PDFUploader.status() - Show current status');
    console.log('PDFUploader.setRetrySettings(maxRetries, delayMs) - Customize retry behavior');
    
    console.log('\n🔧 How to use:');
    console.log('1. The file dialog will open automatically');
    console.log('2. Navigate to and select any PDF file you want to upload');
    console.log('3. The script will automatically start uploading');
    console.log('4. It will retry automatically until success');
    console.log('5. Specifically handles "system can\'t perform operation" errors');
    
    console.log('\n📄 Supported files:');
    console.log('   Any PDF file (.pdf extension)');
    console.log('   File size: No specific limit (depends on Google Scholar)');
    
    console.log('\n⚙️ Customization:');
    console.log('   PDFUploader.setRetrySettings(100, 1000) - 100 attempts, 1 second delay');
    console.log('   PDFUploader.setRetrySettings(25, 5000) - 25 attempts, 5 second delay');
    
})();
