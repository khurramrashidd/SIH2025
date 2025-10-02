document.addEventListener('DOMContentLoaded', () => {

    // --- 1. Active Navigation Link Handler ---
    // This function correctly highlights the active page link in the header.
    const currentPage = window.location.pathname;
    const navLinks = document.querySelectorAll('.nav-links a');
    navLinks.forEach(link => {
        // Remove existing active class from all links
        link.classList.remove('active');
        // Add active class if the link's href matches the current page
        if (link.getAttribute('href') === currentPage) {
            link.classList.add('active');
        }
    });

    // --- 2. Dynamic Gallery Loader (for gallery.html) ---
    const galleryContainer = document.getElementById('gallery-container');
    if (galleryContainer) {
        loadGalleryImages();
    }

    function loadGalleryImages() {
        galleryContainer.innerHTML = '<p>Loading images...</p>';
        fetch('/api/gallery-images')
            .then(response => {
                if (!response.ok) throw new Error(`Network response was not ok: ${response.statusText}`);
                return response.json();
            })
            .then(imageFiles => {
                galleryContainer.innerHTML = ''; // Clear loading message
                if (imageFiles.error) throw new Error(imageFiles.error);
                if (imageFiles.length === 0) {
                    galleryContainer.innerHTML = '<p>No images found in the gallery.</p>';
                    return;
                }
                imageFiles.forEach(fileName => {
                    const img = document.createElement('img');
                    img.src = `/static/gallery/${fileName}`;
                    img.alt = fileName;
                    galleryContainer.appendChild(img);
                });
            })
            .catch(error => {
                console.error('Error fetching gallery images:', error);
                galleryContainer.innerHTML = `<p>Could not load gallery. ${error.message}</p>`;
            });
    }

    // --- 3. Interactive India Map (for learn.html) ---
    const mapContainer = document.getElementById('india-map');
    if (mapContainer) {
        fetch('https://upload.wikimedia.org/wikipedia/commons/8/83/Political_Map_of_India.svg')
            .then(response => response.text())
            .then(svgData => {
                mapContainer.innerHTML = svgData;
                setupMapListeners();
            }).catch(error => {
                console.error('Error fetching map SVG:', error);
                mapContainer.innerHTML = '<p>Could not load interactive map.</p>';
            });
    }

    function setupMapListeners() {
        const infoBox = document.getElementById('map-info-box');
        const artData = {
            'Tamil_Nadu': { name: 'Kolam', desc: 'Intricate geometric patterns drawn with rice flour, often following an Eulerian path around a grid of dots.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Pulli_Kolam.jpg/250px-Pulli_Kolam.jpg' },
            'Andhra_Pradesh': { name: 'Muggu', desc: 'Known for its vibrant designs, Muggu is drawn during festivals to bring good luck and prosperity.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/73/A_Muggu_design.jpg/320px-A_Muggu_design.jpg' },
            'Telangana': { name: 'Muggu', desc: 'Known for its vibrant designs, Muggu is drawn during festivals to bring good luck and prosperity.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/73/A_Muggu_design.jpg/320px-A_Muggu_design.jpg' },
            'West_Bengal': { name: 'Alpana', desc: 'Flowing, artistic motifs made from a paste of rice and water, typically for religious ceremonies.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/Alpana_or_Alpona_at_a_wedding_ceremony_in_Dhaka_01.jpg/320px-Alpana_or_Alpona_at_a_wedding_ceremony_in_Dhaka_01.jpg' },
            'Rajasthan': { name: 'Mandana', desc: 'Bold geometric forms painted on walls and floors using chalk and red ochre to protect the home.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b8/Mandana_Art.jpg/320px-Mandana_Art.jpg' },
            'Maharashtra': { name: 'Rangoli', desc: 'Colorful and elaborate patterns created using colored powders, flowers, and grains, especially during Diwali.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e3/Rangoli_for_Diwali.jpg/320px-Rangoli_for_Diwali.jpg' },
            'Karnataka': { name: 'Rangavalli', desc: 'A form of Rangoli that often uses geometric shapes and floral motifs, popular during festivals.', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e3/Rangoli_for_Diwali.jpg/320px-Rangoli_for_Diwali.jpg' }
        };
        document.querySelectorAll('#india-map .state, #india-map path').forEach(state => {
            state.addEventListener('mouseover', (e) => {
                const stateId = e.target.id || e.target.getAttribute('title');
                const stateName = stateId.replace(/_/g, ' '); // Format name for matching
                const dataKey = Object.keys(artData).find(key => key.replace(/_/g, ' ') === stateName);

                if (dataKey && artData[dataKey]) {
                    const data = artData[dataKey];
                    document.getElementById('info-box-title').textContent = data.name;
                    document.getElementById('info-box-description').textContent = data.desc;
                    document.getElementById('info-box-image').src = data.img;
                    infoBox.style.display = 'block';
                } else {
                    infoBox.style.display = 'none';
                }
            });
        });
    }

    // --- 4. Daily Kolam Puzzle (for puzzle.html) ---
    const puzzleContainer = document.querySelector('.puzzle-container');
    if (puzzleContainer) {
        const puzzles = [
            { title: 'The Simple Square', rules: 'Connect all 4 dots in a single, closed loop.', dots: [[50, 50], [150, 50], [150, 150], [50, 150]], solutionEdges: 4, solutionClosed: true },
            { title: 'The Triangle Path', rules: 'Connect all 3 dots in a single, open path.', dots: [[100, 50], [50, 150], [150, 150]], solutionEdges: 2, solutionClosed: false },
            { title: 'The Zig-Zag Line', rules: 'Connect all 5 dots in an open path, starting from the top-left.', dots: [[30, 30], [170, 70], [30, 110], [170, 150], [30, 190]], solutionEdges: 4, solutionClosed: false }
        ];
        const today = new Date().getDate();
        const puzzle = puzzles[today % puzzles.length];

        document.getElementById('puzzle-title').textContent = puzzle.title;
        document.getElementById('puzzle-rules').textContent = puzzle.rules;
        
        const canvasContainer = document.getElementById('puzzle-canvas-container');
        const canvas = document.createElement('canvas');
        canvas.width = 200;
        canvas.height = 200;
        canvasContainer.appendChild(canvas);
        const ctx = canvas.getContext('2d');
        
        let lines = [];
        let isDrawing = false;
        let startPoint = null;

        function drawPuzzle() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = 'black';
            puzzle.dots.forEach(dot => {
                ctx.beginPath();
                ctx.arc(dot[0], dot[1], 5, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.strokeStyle = 'var(--primary)';
            ctx.lineWidth = 3;
            lines.forEach(line => {
                ctx.beginPath();
                ctx.moveTo(line.start[0], line.start[1]);
                ctx.lineTo(line.end[0], line.end[1]);
                ctx.stroke();
            });
        }

        canvas.addEventListener('mousedown', (e) => {
            const pos = getMousePos(canvas, e);
            startPoint = findClosestDot(pos);
            if (startPoint) isDrawing = true;
        });

        canvas.addEventListener('mouseup', (e) => {
            if (!isDrawing) return;
            const pos = getMousePos(canvas, e);
            const endPoint = findClosestDot(pos);
            if (endPoint && startPoint !== endPoint) {
                // Prevent duplicate lines
                const lineExists = lines.some(line => (line.start === startPoint && line.end === endPoint) || (line.start === endPoint && line.end === startPoint));
                if (!lineExists) {
                    lines.push({ start: startPoint, end: endPoint });
                }
            }
            isDrawing = false;
            startPoint = null;
            drawPuzzle();
        });

        document.getElementById('reset-puzzle-btn').addEventListener('click', () => {
            lines = [];
            const feedback = document.getElementById('puzzle-feedback');
            feedback.textContent = '';
            feedback.className = '';
            drawPuzzle();
        });

        document.getElementById('check-puzzle-btn').addEventListener('click', () => {
            const feedback = document.getElementById('puzzle-feedback');
            const isClosed = lines.length > 2 && lines[0].start === lines[lines.length - 1].end;
            if (lines.length === puzzle.solutionEdges && isClosed === puzzle.solutionClosed) {
                feedback.textContent = 'Correct! Well done!';
                feedback.className = 'success';
            } else {
                feedback.textContent = 'Not quite right. Try again!';
                feedback.className = 'failure';
            }
        });

        function getMousePos(canvas, evt) {
            const rect = canvas.getBoundingClientRect();
            return [evt.clientX - rect.left, evt.clientY - rect.top];
        }

        function findClosestDot(pos) {
            let closestDist = Infinity;
            let closestDot = null;
            puzzle.dots.forEach(dot => {
                const dist = Math.sqrt((pos[0] - dot[0])**2 + (pos[1] - dot[1])**2);
                if (dist < 20 && dist < closestDist) {
                    closestDist = dist;
                    closestDot = dot;
                }
            });
            return closestDot;
        }

        drawPuzzle();
    }


    // --- 5. Kolam Drawing Tool (for index.html) ---
    const drawingCanvas = document.getElementById('drawingCanvas');
    if (drawingCanvas) {
        const ctx = drawingCanvas.getContext('2d');
        const colorPicker = document.getElementById('colorPicker');
        const lineWidthInput = document.getElementById('lineWidth');
        const symmetrySelect = document.getElementById('symmetry');
        const dotGridSelect = document.getElementById('dotGrid');
        const clearBtn = document.getElementById('clearBtn');
        const downloadBtn = document.getElementById('downloadBtn');
        let isDrawing = false;
        let lastX = 0;
        let lastY = 0;

        function resizeCanvas() {
            const containerWidth = drawingCanvas.parentElement.clientWidth;
            const size = Math.min(containerWidth * 0.9, window.innerHeight * 0.7, 800);
            drawingCanvas.width = size;
            drawingCanvas.height = size;
            drawDotGrid();
        }

        function drawDotGrid() {
            ctx.clearRect(0, 0, drawingCanvas.width, drawingCanvas.height);
            const gridSize = parseInt(dotGridSelect.value);
            if (gridSize === 0) return;
            const padding = drawingCanvas.width * 0.1;
            const spacing = (drawingCanvas.width - 2 * padding) / (gridSize - 1);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
            for (let i = 0; i < gridSize; i++) {
                for (let j = 0; j < gridSize; j++) {
                    const x = padding + j * spacing;
                    const y = padding + i * spacing;
                    ctx.beginPath();
                    ctx.arc(x, y, 2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }

        function draw(e) {
            if (!isDrawing) return;
            e.preventDefault();
            const rect = drawingCanvas.getBoundingClientRect();
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            const currentX = clientX - rect.left;
            const currentY = clientY - rect.top;
            const symmetry = parseInt(symmetrySelect.value);
            const centerX = drawingCanvas.width / 2;
            const centerY = drawingCanvas.height / 2;
            ctx.strokeStyle = colorPicker.value;
            ctx.lineWidth = lineWidthInput.value;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            for (let i = 0; i < symmetry; i++) {
                const angle = (i * 2 * Math.PI) / symmetry;
                ctx.save();
                ctx.translate(centerX, centerY);
                ctx.rotate(angle);
                ctx.beginPath();
                ctx.moveTo(lastX - centerX, lastY - centerY);
                ctx.lineTo(currentX - centerX, currentY - centerY);
                ctx.stroke();
                ctx.restore();
            }
            [lastX, lastY] = [currentX, currentY];
        }

        function startDrawing(e) {
            e.preventDefault();
            isDrawing = true;
            const rect = drawingCanvas.getBoundingClientRect();
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            [lastX, lastY] = [clientX - rect.left, clientY - rect.top];
        }

        function stopDrawing() {
            isDrawing = false;
            ctx.beginPath();
        }

        drawingCanvas.addEventListener('mousedown', startDrawing);
        drawingCanvas.addEventListener('mousemove', draw);
        drawingCanvas.addEventListener('mouseup', stopDrawing);
        drawingCanvas.addEventListener('mouseout', stopDrawing);
        drawingCanvas.addEventListener('touchstart', startDrawing, { passive: false });
        drawingCanvas.addEventListener('touchmove', draw, { passive: false });
        drawingCanvas.addEventListener('touchend', stopDrawing);

        clearBtn.addEventListener('click', () => {
            ctx.clearRect(0, 0, drawingCanvas.width, drawingCanvas.height);
            drawDotGrid();
        });

        downloadBtn.addEventListener('click', () => {
            const link = document.createElement('a');
            link.download = 'kolam_design.png';
            link.href = drawingCanvas.toDataURL('image/png');
            link.click();
        });

        dotGridSelect.addEventListener('change', drawDotGrid);
        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();
    }
    
    // --- 6. Kolam Principle Extractor Script (for index.html) ---
    const extractorUploadArea = document.getElementById('extractor-upload-area');
    if (extractorUploadArea) {
        const extractorImageInput = document.getElementById('extractor-image-input');
        const browseFilesBtn = document.getElementById('browse-files-btn');
        const uploadedFileName = document.getElementById('uploaded-file-name');
        const originalKolamDisplay = document.getElementById('original-kolam-display');
        const kolamCodeDisplay = document.getElementById('kolam-code-display');
        const validationChecksList = document.getElementById('validation-checks-list');
        const recreatedKolamDisplay = document.getElementById('recreated-kolam-display');
        const downloadRecreatedBtn = document.getElementById('download-recreated-btn');
        const downloadCodeBtn = document.getElementById('download-code-btn');
        const getAiInsightBtn = document.getElementById('get-ai-insight-btn');
        const aiInsightDisplay = document.getElementById('ai-insight-display');
        let currentKolamCode = null;

        browseFilesBtn.addEventListener('click', () => extractorImageInput.click());
        extractorImageInput.addEventListener('change', () => handleExtractorImageUpload(extractorImageInput.files[0]));

        ['dragover', 'dragleave', 'drop'].forEach(eventName => {
            extractorUploadArea.addEventListener(eventName, e => {
                e.preventDefault();
                e.stopPropagation();
            });
        });
        extractorUploadArea.addEventListener('dragover', () => extractorUploadArea.style.borderColor = 'var(--primary)');
        extractorUploadArea.addEventListener('dragleave', () => extractorUploadArea.style.borderColor = 'rgba(255, 255, 255, 0.4)');
        extractorUploadArea.addEventListener('drop', (e) => {
            extractorUploadArea.style.borderColor = 'rgba(255, 255, 255, 0.4)';
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                handleExtractorImageUpload(files[0]);
            }
        });

        function handleExtractorImageUpload(file) {
            if (!file) return;
            uploadedFileName.textContent = `Uploaded: ${file.name}`;
            aiInsightDisplay.innerHTML = `<p>Click "Get AI Insight" to generate an explanation.</p>`;
            currentKolamCode = null;

            const reader = new FileReader();
            reader.onload = function(e) {
                originalKolamDisplay.src = e.target.result;
                originalKolamDisplay.style.display = 'block';

                fetch('/api/analyze-kolam', {
                    method: 'POST',
                    body: JSON.stringify({ image: e.target.result }),
                    headers: { 'Content-Type': 'application/json' }
                })
                .then(response => {
                    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
                    return response.json();
                })
                .then(data => {
                    if (data.error) throw new Error(data.error);
                    currentKolamCode = data.kolamCode;
                    kolamCodeDisplay.textContent = JSON.stringify(data.kolamCode, null, 2);
                    populateValidationChecks(data.validationChecks || []);
                    if (data.recreatedKolamImage) {
                        recreatedKolamDisplay.src = data.recreatedKolamImage;
                        recreatedKolamDisplay.style.display = 'block';
                    } else {
                        recreatedKolamDisplay.style.display = 'none';
                    }
                })
                .catch(error => {
                    console.error('Error analyzing Kolam:', error);
                    kolamCodeDisplay.textContent = `Error: ${error.message}`;
                    validationChecksList.innerHTML = `<li class="failed"><i class="fas fa-times-circle"></i> <span>Analysis Failed</span></li>`;
                    recreatedKolamDisplay.style.display = 'none';
                });
            };
            reader.readAsDataURL(file);
        }

        function populateValidationChecks(checks) {
            validationChecksList.innerHTML = '';
            if (checks.length === 0) {
                validationChecksList.innerHTML = '<li>No validation checks available.</li>';
                return;
            }
            checks.forEach(check => {
                const li = document.createElement('li');
                li.className = check.passed ? 'passed' : 'failed';
                li.innerHTML = `<i class="fas ${check.passed ? 'fa-check-circle' : 'fa-times-circle'}"></i> <span>${check.name}</span>`;
                validationChecksList.appendChild(li);
            });
        }

        downloadRecreatedBtn.addEventListener('click', () => {
            if (recreatedKolamDisplay.src && recreatedKolamDisplay.src.startsWith('data:image')) {
                const link = document.createElement('a');
                link.download = 'recreated_kolam.png';
                link.href = recreatedKolamDisplay.src;
                link.click();
            } else { alert('No recreated Kolam to download.'); }
        });

        downloadCodeBtn.addEventListener('click', () => {
            if (kolamCodeDisplay.textContent && !kolamCodeDisplay.textContent.startsWith('Error')) {
                const blob = new Blob([kolamCodeDisplay.textContent], { type: 'application/json' });
                const link = document.createElement('a');
                link.download = 'kolam_code.json';
                link.href = URL.createObjectURL(blob);
                link.click();
                URL.revokeObjectURL(link.href);
            } else { alert('No Kolam code to download.'); }
        });

        getAiInsightBtn.addEventListener('click', () => {
            if (!currentKolamCode) {
                alert('Please analyze a Kolam image first to get insights.');
                return;
            }
            aiInsightDisplay.innerHTML = `<p>🧠 Generating explanation... Please wait.</p>`;
            fetch('/api/explain-kolam', {
                method: 'POST',
                body: JSON.stringify({ kolamCode: currentKolamCode }),
                headers: { 'Content-Type': 'application/json' }
            })
            .then(response => {
                if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
                return response.json();
            })
            .then(data => {
                if (data.error) throw new Error(data.error);
                aiInsightDisplay.innerHTML = `<p>${data.explanation.replace(/\n/g, '<br>')}</p>`;
            })
            .catch(error => {
                console.error('Error getting AI insight:', error);
                aiInsightDisplay.innerHTML = `<p style="color: var(--accent);">Error: ${error.message}</p>`;
            });
        });
    }
});