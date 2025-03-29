import React from 'react';

interface ImageTestProps {
  src?: string;
}

export default function ImageTest({ src = '/CreatorPic.jpeg' }: ImageTestProps) {
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState(false);

  const handleLoad = () => {
    console.log("✅ Image loaded successfully!");
    setLoading(false);
    setSuccess(true);
  };

  const handleError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    console.error("❌ Image failed to load:", e.currentTarget.src);
    setLoading(false);
    setError(e.currentTarget.src);
  };

  return (
    <div className="p-4 border rounded-lg mb-4">
      <h2 className="text-lg font-bold mb-2">Image Test Component</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="border p-3 rounded">
          <h3 className="text-sm font-medium mb-2">Standard Path</h3>
          <img 
            src={src} 
            alt="Test image standard"
            className="w-full h-24 object-cover rounded-lg mb-2"
            onLoad={handleLoad}
            onError={handleError}
          />
          <div className="text-xs">
            {loading && <p className="text-blue-500">Loading...</p>}
            {error && <p className="text-red-500">Failed to load: {error}</p>}
            {success && <p className="text-green-500">Image loaded successfully!</p>}
          </div>
        </div>

        <div className="border p-3 rounded">
          <h3 className="text-sm font-medium mb-2">API Path</h3>
          <img 
            src={`/api/image?path=${encodeURIComponent(src)}`} 
            alt="Test image API"
            className="w-full h-24 object-cover rounded-lg"
          />
        </div>

        <div className="border p-3 rounded">
          <h3 className="text-sm font-medium mb-2">Absolute Path</h3>
          <img 
            src={`${window.location.origin}${src}`} 
            alt="Test image absolute"
            className="w-full h-24 object-cover rounded-lg"
          />
        </div>
      </div>

      <div className="mt-4 text-xs text-gray-500">
        <p>Testing image: {src}</p>
        <p>Current URL: {window.location.href}</p>
      </div>
    </div>
  );
}