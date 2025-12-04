export default function SetupPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white shadow-lg rounded-lg p-8">
          <div className="text-center mb-8">
            <div className="mx-auto w-16 h-16 bg-blue-600 rounded-lg flex items-center justify-center mb-4">
              <span className="text-2xl font-bold text-white">BC</span>
            </div>
            <h1 className="text-3xl font-bold text-gray-900">Setup Required</h1>
            <p className="text-gray-600 mt-2">Configure your Supabase credentials to get started</p>
          </div>

          <div className="space-y-6">
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm text-yellow-700">
                    The application needs Supabase credentials to function. Please follow the steps below to configure your project.
                  </p>
                </div>
              </div>
            </div>

            <div className="prose max-w-none">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Step-by-Step Setup</h2>
              
              <div className="space-y-6">
                <div className="border-l-4 border-blue-500 pl-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">1. Create a Supabase Project</h3>
                  <ol className="list-decimal list-inside space-y-1 text-gray-700">
                    <li>Go to <a href="https://supabase.com/dashboard" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Supabase Dashboard</a></li>
                    <li>Click "New Project"</li>
                    <li>Fill in project name: <code className="bg-gray-100 px-2 py-1 rounded">building-compliance</code></li>
                    <li>Choose a strong database password</li>
                    <li>Select a region (closest to Ghana)</li>
                    <li>Wait for project creation (~2 minutes)</li>
                  </ol>
                </div>

                <div className="border-l-4 border-green-500 pl-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">2. Get Your API Credentials</h3>
                  <ol className="list-decimal list-inside space-y-1 text-gray-700">
                    <li>In your Supabase project, click <strong>Settings</strong> (gear icon)</li>
                    <li>Go to <strong>API</strong> section</li>
                    <li>Copy the <strong>Project URL</strong></li>
                    <li>Copy the <strong>anon public</strong> key (under Project API keys)</li>
                  </ol>
                  <div className="mt-3 p-3 bg-gray-50 rounded">
                    <p className="text-sm font-medium text-gray-700">Quick link:</p>
                    <a 
                      href="https://supabase.com/dashboard/project/_/settings/api" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline text-sm"
                    >
                      https://supabase.com/dashboard/project/_/settings/api
                    </a>
                  </div>
                </div>

                <div className="border-l-4 border-purple-500 pl-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">3. Update .env.local File</h3>
                  <ol className="list-decimal list-inside space-y-1 text-gray-700">
                    <li>Open the <code className="bg-gray-100 px-2 py-1 rounded">.env.local</code> file in your project root</li>
                    <li>Replace the placeholder values with your actual credentials:</li>
                  </ol>
                  <div className="mt-3 bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
                    <pre className="text-sm">
{`NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`}
                    </pre>
                  </div>
                  <p className="text-sm text-gray-600 mt-2">
                    ⚠️ Make sure to use your actual values, not these examples!
                  </p>
                </div>

                <div className="border-l-4 border-orange-500 pl-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">4. Set Up Database</h3>
                  <ol className="list-decimal list-inside space-y-1 text-gray-700">
                    <li>In Supabase Dashboard, go to <strong>SQL Editor</strong></li>
                    <li>Click <strong>New Query</strong></li>
                    <li>Open <code className="bg-gray-100 px-2 py-1 rounded">database/schema.sql</code> from this project</li>
                    <li>Copy all content and paste into SQL Editor</li>
                    <li>Click <strong>Run</strong> (or press Ctrl+Enter)</li>
                    <li>Wait for completion (should see "Success" message)</li>
                  </ol>
                </div>

                <div className="border-l-4 border-red-500 pl-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">5. Restart Development Server</h3>
                  <ol className="list-decimal list-inside space-y-1 text-gray-700">
                    <li>Stop the current dev server (Ctrl+C)</li>
                    <li>Start it again:</li>
                  </ol>
                  <div className="mt-3 bg-gray-900 text-gray-100 p-4 rounded-lg">
                    <pre className="text-sm">npm run dev</pre>
                  </div>
                  <p className="text-sm text-gray-600 mt-2">
                    The app should now load without errors!
                  </p>
                </div>
              </div>

              <div className="mt-8 p-6 bg-blue-50 rounded-lg">
                <h3 className="text-lg font-semibold text-blue-900 mb-2">Need More Help?</h3>
                <p className="text-blue-800 mb-3">
                  For detailed instructions with screenshots, see the <code className="bg-blue-100 px-2 py-1 rounded">SETUP.md</code> file in the project root.
                </p>
                <p className="text-sm text-blue-700">
                  If you encounter any issues, check the troubleshooting section in SETUP.md or README.md
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
