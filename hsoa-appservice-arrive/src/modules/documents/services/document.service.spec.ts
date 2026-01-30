import { DocumentService } from './document.service';
import { DocumentStorageClient } from '@hsoa/hsoa-api-documents';
import { LoggerService } from '@hsoa/hsoa-library-logging';

describe('DocumentService', () => {
  let service: DocumentService;
  let mockDocumentStorageClient: jest.Mocked<DocumentStorageClient>;
  let mockLogger: jest.Mocked<LoggerService>;

  beforeEach(() => {
    // Mock DocumentStorageClient
    mockDocumentStorageClient = {
      generateProviderSignedUrlForToken: jest.fn(),
    } as any;

    // Mock LoggerService
    mockLogger = {
      log: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
      debug: jest.fn(),
      verbose: jest.fn(),
      info: jest.fn(),
    } as any;

    // Directly instantiate the service with mocks
    service = new DocumentService(mockLogger, mockDocumentStorageClient);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getProviderSignedUrlForToken', () => {
    it('should return signed URL for valid token', async () => {
      // Arrange
      const token = 'valid.jwt.token';
      const mockResponse = {
        signedUrl: 'https://s3.amazonaws.com/bucket/document.pdf?signature=xyz',
      };

      mockDocumentStorageClient.generateProviderSignedUrlForToken.mockResolvedValueOnce(
        mockResponse,
      );

      // Act
      const result = await service.getProviderSignedUrlForToken(token);

      // Assert
      expect(result).toEqual(mockResponse);
      expect(result.signedUrl).toBe(mockResponse.signedUrl);
      expect(
        // eslint-disable-next-line @typescript-eslint/unbound-method
        mockDocumentStorageClient.generateProviderSignedUrlForToken,
      ).toHaveBeenCalledWith({ token });
      expect(
        // eslint-disable-next-line @typescript-eslint/unbound-method
        mockDocumentStorageClient.generateProviderSignedUrlForToken,
      ).toHaveBeenCalledTimes(1);
    });

    it('should handle different storage providers', async () => {
      // Arrange
      const token = 'another.token';
      const mockResponse = {
        signedUrl:
          'https://storage.googleapis.com/bucket/file.pdf?GoogleAccessId=123',
      };

      mockDocumentStorageClient.generateProviderSignedUrlForToken.mockResolvedValueOnce(
        mockResponse,
      );

      // Act
      const result = await service.getProviderSignedUrlForToken(token);

      // Assert
      expect(result.signedUrl).toBe(mockResponse.signedUrl);
    });

    it('should throw error when document storage client fails', async () => {
      // Arrange
      const token = 'invalid.token';
      const error = new Error('Invalid token');

      mockDocumentStorageClient.generateProviderSignedUrlForToken.mockRejectedValueOnce(
        error,
      );

      // Act & Assert
      await expect(service.getProviderSignedUrlForToken(token)).rejects.toThrow(
        `Failed to generate signed url for token ${token}`,
      );
    });

    it('should throw error with correct message for expired token', async () => {
      // Arrange
      const token = 'expired.token';
      const error = new Error('Token has expired');

      mockDocumentStorageClient.generateProviderSignedUrlForToken.mockRejectedValueOnce(
        error,
      );

      // Act & Assert
      await expect(service.getProviderSignedUrlForToken(token)).rejects.toThrow(
        `Failed to generate signed url for token ${token}`,
      );
    });

    it('should handle network errors from document storage client', async () => {
      // Arrange
      const token = 'valid.token';
      const error = new Error('Network timeout');

      mockDocumentStorageClient.generateProviderSignedUrlForToken.mockRejectedValueOnce(
        error,
      );

      // Act & Assert
      await expect(
        service.getProviderSignedUrlForToken(token),
      ).rejects.toThrow();
      expect(
        // eslint-disable-next-line @typescript-eslint/unbound-method
        mockDocumentStorageClient.generateProviderSignedUrlForToken,
      ).toHaveBeenCalledWith({ token });
    });

    it('should handle empty token', async () => {
      // Arrange
      const token = '';
      const error = new Error('Token is required');

      mockDocumentStorageClient.generateProviderSignedUrlForToken.mockRejectedValueOnce(
        error,
      );

      // Act & Assert
      await expect(
        service.getProviderSignedUrlForToken(token),
      ).rejects.toThrow();
    });
  });
});
