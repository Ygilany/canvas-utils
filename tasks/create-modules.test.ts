import 'dotenv/config';
console.log(process.env.CANVAS_API_KEY);

describe('Environment Variables', () => {
  test('should be able to read CANVAS_API_KEY from .env file', () => {
    expect(process.env.CANVAS_API_KEY).toBeDefined();
    expect(typeof process.env.CANVAS_API_KEY).toBe('string');
  });

  test('should have a non-empty CANVAS_API_KEY value', () => {
    // Test that the API key is not empty
    expect(process.env.CANVAS_API_KEY).not.toBe('');
    expect(process.env.CANVAS_API_KEY?.length).toBeGreaterThan(0);
  });

  test('should load environment variables when dotenv is imported', () => {
    // This test verifies that dotenv/config is working
    const originalEnv = process.env.CANVAS_API_KEY;
    
    // Temporarily clear the environment variable
    delete process.env.CANVAS_API_KEY;
    
    // Re-import dotenv to reload environment variables
    jest.resetModules();
    require('dotenv/config');
    
    // Check if the environment variable is loaded
    expect(process.env.CANVAS_API_KEY).toBeDefined();
    
    // Restore original value
    process.env.CANVAS_API_KEY = originalEnv;
  });
});

describe('Main Application', () => {
  test('should be able to import and run the main application', () => {
    // Test that the main application can be imported without errors
    expect(() => {
      require('./create-modules.ts');
    }).not.toThrow();
  });

  test('should log the CANVAS_API_KEY when executed', () => {
    // Use jest.isolateModules to ensure clean module loading
    const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
    
    jest.isolateModules(() => {
      // Import the module in isolation
      require('./create-modules.ts');
    });
    
    // Verify that console.log was called with the environment variable
    expect(consoleSpy).toHaveBeenCalledWith(process.env.CANVAS_API_KEY);
    
    // Restore console.log
    consoleSpy.mockRestore();
  });
}); 