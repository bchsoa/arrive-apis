import { Test, TestingModule } from '@nestjs/testing';
import { HttpStatus } from '@nestjs/common';
import { DocumentController } from './document.controller';
import { DocumentService } from '../services/document.service';

describe('DocumentController', () => {
  let controller: DocumentController;
  let mockDocumentService: jest.Mocked<DocumentService>;

  beforeEach(async () => {
    // Mock DocumentService
    mockDocumentService = {
      getProviderSignedUrlForToken: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DocumentController],
      providers: [
        {
          provide: DocumentService,
          useValue: mockDocumentService,
        },
      ],
    }).compile();

    controller = module.get<DocumentController>(DocumentController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getDocumentByToken', () => {
    it('should redirect to signed URL with valid token', async () => {
      // Arrange
      const token = 'valid.jwt.token';
      const mockSignedUrl = 'https://s3.amazonaws.com/signed-url';

      mockDocumentService.getProviderSignedUrlForToken.mockResolvedValueOnce({
        signedUrl: mockSignedUrl,
      });

      // Act
      const result = await controller.getDocumentByToken(token);

      // Assert
      expect(result).toBeDefined();
      expect(result.url).toBe(mockSignedUrl);
      expect(result.statusCode).toBe(HttpStatus.TEMPORARY_REDIRECT);
      expect(
        // eslint-disable-next-line @typescript-eslint/unbound-method
        mockDocumentService.getProviderSignedUrlForToken,
      ).toHaveBeenCalledWith(token);
    });

    it('should handle different signed URLs', async () => {
      // Arrange
      const token = 'another.valid.token';
      const mockSignedUrl =
        'https://storage.googleapis.com/bucket/file?signature=xyz';

      mockDocumentService.getProviderSignedUrlForToken.mockResolvedValueOnce({
        signedUrl: mockSignedUrl,
      });

      // Act
      const result = await controller.getDocumentByToken(token);

      // Assert
      expect(result.url).toBe(mockSignedUrl);
      expect(result.statusCode).toBe(HttpStatus.TEMPORARY_REDIRECT);
    });

    it('should throw error when service fails', async () => {
      // Arrange
      const token = 'invalid.token';
      const error = new Error('Token verification failed');

      mockDocumentService.getProviderSignedUrlForToken.mockRejectedValueOnce(
        error,
      );

      // Act & Assert
      await expect(controller.getDocumentByToken(token)).rejects.toThrow();
    });

    it('should handle expired token error', async () => {
      // Arrange
      const token = 'expired.token';
      const error = new Error('Token expired');

      mockDocumentService.getProviderSignedUrlForToken.mockRejectedValueOnce(
        error,
      );

      // Act & Assert
      await expect(controller.getDocumentByToken(token)).rejects.toThrow();
      expect(
        // eslint-disable-next-line @typescript-eslint/unbound-method
        mockDocumentService.getProviderSignedUrlForToken,
      ).toHaveBeenCalledWith(token);
    });
  });
});
