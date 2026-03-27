# 🎨 AI Smart Campaign & Banner Generator

A complete hackathon project that generates promotional banners based on user input using rule-based AI logic. Features a modern responsive frontend and a minimal Django backend API.

## 🚀 Features

- **Smart Text Generation**: Rule-based AI generates 3 banner variations
- **Emotion-Based Styling**: Different gradients based on tone (exciting, professional, urgent)
- **Responsive Design**: Works on desktop, tablet, and mobile
- **PNG Download**: Export banners as high-quality images (1080x1080)
- **AI Suggestions**: Get campaign name suggestions
- **Loading Animations**: Smooth user experience with loading states

## 📁 Project Structure

```
banner-generator/
├── frontend/
│   ├── index.html      # Main UI
│   ├── style.css       # Modern styling with gradients
│   └── script.js       # Frontend logic and API calls
└── backend/
    ├── manage.py       # Django management script
    ├── requirements.txt # Python dependencies
    ├── banner_project/ # Django project
    │   ├── __init__.py
    │   ├── settings.py
    │   ├── urls.py
    │   └── wsgi.py
    └── generator/      # Django app
        ├── __init__.py
        ├── views.py    # API logic
        └── urls.py     # URL routing
```

## 🛠️ Setup Instructions

### Prerequisites

- Python 3.8 or higher
- Modern web browser with JavaScript enabled

### Step 1: Backend Setup

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Create virtual environment:**
   ```bash
   python -m venv venv
   ```

3. **Activate virtual environment:**
   - Windows: `venv\Scripts\activate`
   - macOS/Linux: `source venv/bin/activate`

4. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

5. **Run database migrations:**
   ```bash
   python manage.py migrate
   ```

6. **Start Django server:**
   ```bash
   python manage.py runserver
   ```

   The backend will run on `http://localhost:8000`

### Step 2: Frontend Setup

1. **Open frontend in browser:**
   - Simply open `frontend/index.html` in your web browser
   - Or serve it with a local server (optional)

2. **Alternative: Use Python's built-in server:**
   ```bash
   cd frontend
   python -m http.server 3000
   ```
   Then open `http://localhost:3000`

## 🎯 Usage

1. **Enter Campaign Details:**
   - Campaign Name: e.g., "Summer Sale"
   - Type: Sale, Festival, Event, or Announcement
   - Emotion: Exciting, Professional, or Urgent

2. **Generate Banners:**
   - Click "✨ Generate Banners"
   - Wait for AI to create 3 variations

3. **Download & Use:**
   - View banner previews
   - Download as PNG (1080x1080)
   - Copy text to clipboard

## 🔧 API Documentation

### POST /api/generate/

Generates banner messages based on campaign parameters.

**Request Body:**
```json
{
  "campaign_name": "Summer Sale",
  "type": "sale",
  "emotion": "exciting",
  "randomness": "medium"
}
```

**Response:**
```json
{
  "campaign_name": "Summer Sale",
  "messages": [
    "🎯 MEGA SALE",
    "💥 LIMITED OFFER",
    "🔥 FLAT 50% OFF"
  ],
  "type": "sale",
  "emotion": "exciting",
  "randomness": "medium"
}
```

## 🎨 Customization

### Adding New Campaign Types

Edit `backend/generator/views.py`:

```python
TEXT_TEMPLATES = {
    'sale': [...],
    'festival': [...],
    'event': [...],
    'announcement': [...],
    'new_type': ['NEW MESSAGE 1', 'NEW MESSAGE 2']  # Add here
}
```

### Modifying Colors

Edit `frontend/style.css`:

```css
.gradient-exciting {
    background: linear-gradient(135deg, #your-color1, #your-color2);
}
```

## 🐛 Troubleshooting

### Backend Issues

- **Port 8000 already in use:** Change port with `python manage.py runserver 8001`
- **CORS errors:** Ensure `corsheaders` is installed and configured
- **Import errors:** Activate virtual environment and reinstall requirements

### Frontend Issues

- **API connection failed:** Ensure backend is running on port 8000
- **Download not working:** Check browser console for html2canvas errors
- **Styling issues:** Ensure Bootstrap CDN is accessible

## 📝 Development Notes

- **Beginner-friendly:** Simple code structure with clear comments
- **No database:** Uses in-memory processing only
- **CORS enabled:** Frontend can connect to backend
- **Fallback logic:** Frontend works even if backend is down
- **Responsive:** Mobile-first design approach

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is created for hackathon purposes. Feel free to use and modify as needed.

---

**Built with ❤️ for Hackathon 2026**
