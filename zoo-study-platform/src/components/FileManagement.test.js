import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

jest.mock('../firebase', () => ({
  auth: { currentUser: { uid: 'u1', displayName: 'Alice' } },
}));

jest.mock('../services/groupFiles', () => ({
  getGroupFolders: jest.fn(),
  getGroupFolderFiles: jest.fn(),
  uploadGroupFile: jest.fn(),
  deleteGroupFile: jest.fn(),
  createGroupFolder: jest.fn(),
  deleteGroupFolder: jest.fn(),
  downloadGroupFile: jest.fn(),
  validateFile: jest.fn(),
  formatFileSize: jest.fn(),
  getFileTypeIcon: jest.fn(),
  rateFile: jest.fn(),
}));

import {
  getGroupFolders,
  getGroupFolderFiles,
  uploadGroupFile,
  deleteGroupFile,
  createGroupFolder,
  deleteGroupFolder,
  downloadGroupFile,
  validateFile,
  formatFileSize,
  getFileTypeIcon,
  rateFile,
} from '../services/groupFiles';
import * as firebase from '../firebase';
import FileManagement from './FileManagement';

const mockFolders = ['Lectures', 'Assignments'];
const mockFile = {
  name: 'lecture1.pdf',
  size: 1024,
  uploaderName: 'Alice',
  uploadedAt: new Date('2024-01-01'),
  uploaderId: 'u1',
  metaId: 'meta1',
  upvotes: 2,
  downvotes: 1,
  voters: {},
};

beforeEach(() => {
  jest.clearAllMocks();
  firebase.auth.currentUser = { uid: 'u1', displayName: 'Alice' };
  getGroupFolders.mockResolvedValue({ success: true, folders: mockFolders });
  getGroupFolderFiles.mockResolvedValue({ success: true, files: [mockFile] });
  uploadGroupFile.mockResolvedValue({ success: true, fileName: 'lecture1.pdf' });
  deleteGroupFile.mockResolvedValue({ success: true });
  createGroupFolder.mockResolvedValue({ success: true });
  deleteGroupFolder.mockResolvedValue({ success: true });
  downloadGroupFile.mockResolvedValue({ success: true });
  validateFile.mockReturnValue({ valid: true });
  formatFileSize.mockReturnValue('1 KB');
  getFileTypeIcon.mockReturnValue('📄');
  rateFile.mockResolvedValue({ success: true, upvotes: 3, downvotes: 1, userVote: 'up' });
});

const renderFM = (groupId = 'g1') => render(<FileManagement groupId={groupId} />);

// helper: render and wait for folders to finish loading
const renderAndLoad = async (groupId = 'g1') => {
  renderFM(groupId);
  await waitFor(() => screen.getByText(/📂 Lectures/));
};

describe('FileManagement', () => {
  it('renders Folders heading', async () => {
    renderFM();
    expect(screen.getByText('Folders')).toBeInTheDocument();
  });

  it('shows loading state initially', () => {
    getGroupFolders.mockReturnValue(new Promise(() => {}));
    renderFM();
    expect(screen.getByText('Loading folders...')).toBeInTheDocument();
  });

  it('shows folder buttons after loading', async () => {
    await renderAndLoad();
    expect(screen.getByText(/📂 Lectures/)).toBeInTheDocument();
    expect(screen.getByText(/📂 Assignments/)).toBeInTheDocument();
  });

  it('shows empty state when no folders', async () => {
    getGroupFolders.mockResolvedValue({ success: true, folders: [] });
    renderFM();
    await waitFor(() => {
      expect(screen.getByText('No folders yet')).toBeInTheDocument();
    });
  });

  it('shows error when getGroupFolders fails', async () => {
    getGroupFolders.mockResolvedValue({ success: false, error: 'Permission denied' });
    renderFM();
    await waitFor(() => {
      expect(screen.getByText('Permission denied')).toBeInTheDocument();
    });
  });

  it('shows default error when getGroupFolders fails without message', async () => {
    getGroupFolders.mockResolvedValue({ success: false });
    renderFM();
    await waitFor(() => {
      expect(screen.getByText('Failed to load folders')).toBeInTheDocument();
    });
  });

  it('shows select prompt when no folder selected', async () => {
    await renderAndLoad();
    expect(screen.getByText(/Select a folder to view files/)).toBeInTheDocument();
  });

  it('loads files when folder is clicked', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => {
      expect(getGroupFolderFiles).toHaveBeenCalledWith('g1', 'Lectures');
    });
  });

  it('shows file name after selecting folder', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => {
      expect(screen.getByText('lecture1.pdf')).toBeInTheDocument();
    });
  });

  it('shows file size from formatFileSize', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => {
      expect(screen.getByText('1 KB')).toBeInTheDocument();
    });
  });

  it('shows uploader name', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => {
      expect(screen.getByText(/Alice/)).toBeInTheDocument();
    });
  });

  it('shows No files message when folder is empty', async () => {
    getGroupFolderFiles.mockResolvedValue({ success: true, files: [] });
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => {
      expect(screen.getByText('No files in this folder')).toBeInTheDocument();
    });
  });

  it('shows error when getGroupFolderFiles fails', async () => {
    getGroupFolderFiles.mockResolvedValue({ success: false, error: 'Load failed' });
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => {
      expect(screen.getByText('Load failed')).toBeInTheDocument();
    });
  });

  it('shows default error when getGroupFolderFiles fails without message', async () => {
    getGroupFolderFiles.mockResolvedValue({ success: false });
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => {
      expect(screen.getByText('Failed to load files')).toBeInTheDocument();
    });
  });

  it('renders + Folder button', () => {
    renderFM();
    expect(screen.getByText('+ Folder')).toBeInTheDocument();
  });

  it('shows create folder form when + Folder is clicked', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText('+ Folder'));
    expect(screen.getByPlaceholderText('Folder name')).toBeInTheDocument();
    expect(screen.getByText('Create')).toBeInTheDocument();
    expect(screen.getByText('Cancel')).toBeInTheDocument();
  });

  it('hides create folder form when Cancel is clicked', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText('+ Folder'));
    fireEvent.click(screen.getByText('Cancel'));
    expect(screen.queryByPlaceholderText('Folder name')).not.toBeInTheDocument();
  });

  it('calls createGroupFolder when Create is clicked with a name', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText('+ Folder'));
    fireEvent.change(screen.getByPlaceholderText('Folder name'), {
      target: { value: 'New Folder' },
    });
    fireEvent.click(screen.getByText('Create'));
    await waitFor(() => {
      expect(createGroupFolder).toHaveBeenCalledWith('g1', 'New Folder');
    });
  });

  it('hides folder form after successful creation', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText('+ Folder'));
    fireEvent.change(screen.getByPlaceholderText('Folder name'), {
      target: { value: 'New Folder' },
    });
    fireEvent.click(screen.getByText('Create'));
    await waitFor(() => {
      expect(screen.queryByPlaceholderText('Folder name')).not.toBeInTheDocument();
    });
  });

  it('shows error when folder name is empty', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText('+ Folder'));
    fireEvent.click(screen.getByText('Create'));
    expect(screen.getByText('Folder name cannot be empty')).toBeInTheDocument();
    expect(createGroupFolder).not.toHaveBeenCalled();
  });

  it('shows error when createGroupFolder fails', async () => {
    createGroupFolder.mockResolvedValue({ success: false, error: 'Already exists' });
    await renderAndLoad();
    fireEvent.click(screen.getByText('+ Folder'));
    fireEvent.change(screen.getByPlaceholderText('Folder name'), {
      target: { value: 'Dupe' },
    });
    fireEvent.click(screen.getByText('Create'));
    await waitFor(() => {
      expect(screen.getByText('Already exists')).toBeInTheDocument();
    });
  });

  it('creates folder on Enter key', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText('+ Folder'));
    const input = screen.getByPlaceholderText('Folder name');
    fireEvent.change(input, { target: { value: 'Key Folder' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => {
      expect(createGroupFolder).toHaveBeenCalledWith('g1', 'Key Folder');
    });
  });

  it('shows Choose File button when folder is selected', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => {
      expect(screen.getByText(/Choose File/)).toBeInTheDocument();
    });
  });

  it('shows file validation error when file is invalid', async () => {
    validateFile.mockReturnValue({ valid: false, error: 'File too large' });
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => screen.getByText(/Choose File/));

    const file = new File(['x'.repeat(1000)], 'big.pdf', { type: 'application/pdf' });
    const input = document.querySelector('input[type="file"]');
    fireEvent.change(input, { target: { files: [file] } });

    expect(screen.getByText('File too large')).toBeInTheDocument();
    expect(screen.queryByText('⬆️ Upload')).not.toBeInTheDocument();
  });

  it('shows file preview after valid file is selected', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => screen.getByText(/Choose File/));

    const file = new File(['content'], 'notes.pdf', { type: 'application/pdf' });
    const input = document.querySelector('input[type="file"]');
    fireEvent.change(input, { target: { files: [file] } });

    expect(screen.getByText('notes.pdf')).toBeInTheDocument();
    expect(screen.getByText('⬆️ Upload')).toBeInTheDocument();
    expect(screen.getByText('✕ Cancel')).toBeInTheDocument();
  });

  it('clears file selection when Cancel is clicked', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => screen.getByText(/Choose File/));

    const file = new File(['content'], 'notes.pdf', { type: 'application/pdf' });
    const input = document.querySelector('input[type="file"]');
    fireEvent.change(input, { target: { files: [file] } });

    fireEvent.click(screen.getByText('✕ Cancel'));
    expect(screen.queryByText('notes.pdf')).not.toBeInTheDocument();
    expect(screen.queryByText('⬆️ Upload')).not.toBeInTheDocument();
  });

  it('calls uploadGroupFile when Upload is clicked', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => screen.getByText(/Choose File/));

    const file = new File(['content'], 'notes.pdf', { type: 'application/pdf' });
    const input = document.querySelector('input[type="file"]');
    fireEvent.change(input, { target: { files: [file] } });

    fireEvent.click(screen.getByText('⬆️ Upload'));
    await waitFor(() => {
      expect(uploadGroupFile).toHaveBeenCalledWith(
        'g1',
        'Lectures',
        file,
        'u1',
        'Alice',
        expect.any(Function),
      );
    });
  });

  it('clears file preview after successful upload', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => screen.getByText(/Choose File/));

    const file = new File(['content'], 'notes.pdf', { type: 'application/pdf' });
    const input = document.querySelector('input[type="file"]');
    fireEvent.change(input, { target: { files: [file] } });

    fireEvent.click(screen.getByText('⬆️ Upload'));
    await waitFor(() => {
      expect(screen.queryByText('⬆️ Upload')).not.toBeInTheDocument();
    });
  });

  it('shows error when upload fails', async () => {
    uploadGroupFile.mockResolvedValue({ success: false, error: 'Upload failed' });
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => screen.getByText(/Choose File/));

    const file = new File(['content'], 'notes.pdf', { type: 'application/pdf' });
    const input = document.querySelector('input[type="file"]');
    fireEvent.change(input, { target: { files: [file] } });

    fireEvent.click(screen.getByText('⬆️ Upload'));
    await waitFor(() => {
      expect(screen.getByText('Upload failed')).toBeInTheDocument();
    });
  });

  it('calls downloadGroupFile when download button is clicked', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => screen.getByText('lecture1.pdf'));

    fireEvent.click(screen.getByTitle('Download file'));
    await waitFor(() => {
      expect(downloadGroupFile).toHaveBeenCalledWith('g1', 'Lectures', 'lecture1.pdf');
    });
  });

  it('shows error when download fails', async () => {
    downloadGroupFile.mockResolvedValue({ success: false, error: 'Download failed' });
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => screen.getByText('lecture1.pdf'));

    fireEvent.click(screen.getByTitle('Download file'));
    await waitFor(() => {
      expect(screen.getByText('Download failed')).toBeInTheDocument();
    });
  });

  it('shows delete file button for own files', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => screen.getByText('lecture1.pdf'));
    expect(screen.getByTitle('Delete file')).toBeInTheDocument();
  });

  it('hides delete file button for files uploaded by others', async () => {
    getGroupFolderFiles.mockResolvedValue({
      success: true,
      files: [{ ...mockFile, uploaderId: 'u2' }],
    });
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => screen.getByText('lecture1.pdf'));
    expect(screen.queryByTitle('Delete file')).not.toBeInTheDocument();
  });

  it('first delete click shows confirm message', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => screen.getByText('lecture1.pdf'));

    fireEvent.click(screen.getByTitle('Delete file'));
    await waitFor(() => {
      expect(
        screen.getByText(/Click delete again to confirm removing "lecture1.pdf"/),
      ).toBeInTheDocument();
    });
    expect(deleteGroupFile).not.toHaveBeenCalled();
  });

  it('second delete click calls deleteGroupFile', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => screen.getByText('lecture1.pdf'));

    fireEvent.click(screen.getByTitle('Delete file'));
    await waitFor(() => screen.getByText(/Click delete again to confirm/));
    fireEvent.click(screen.getByTitle('Delete file'));

    await waitFor(() => {
      expect(deleteGroupFile).toHaveBeenCalledWith('g1', 'Lectures', 'lecture1.pdf');
    });
  });

  it('first delete folder click shows confirm message', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getAllByTitle('Delete folder')[0]);
    await waitFor(() => {
      expect(
        screen.getByText(/Click delete again to confirm removing folder/),
      ).toBeInTheDocument();
    });
    expect(deleteGroupFolder).not.toHaveBeenCalled();
  });

  it('second delete folder click calls deleteGroupFolder', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getAllByTitle('Delete folder')[0]);
    await waitFor(() => screen.getByText(/Click delete again to confirm removing folder/));
    fireEvent.click(screen.getAllByTitle('Delete folder')[0]);

    await waitFor(() => {
      expect(deleteGroupFolder).toHaveBeenCalledWith('g1', 'Lectures');
    });
  });

  it('shows error when folder deletion fails', async () => {
    deleteGroupFolder.mockResolvedValue({ success: false, error: 'Not empty' });
    await renderAndLoad();
    fireEvent.click(screen.getAllByTitle('Delete folder')[0]);
    await waitFor(() => screen.getByText(/Click delete again to confirm removing folder/));
    fireEvent.click(screen.getAllByTitle('Delete folder')[0]);

    await waitFor(() => {
      expect(screen.getByText('Not empty')).toBeInTheDocument();
    });
  });

  it('renders upvote and downvote buttons when metaId present', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => screen.getByText('lecture1.pdf'));

    expect(screen.getByTitle('Helpful')).toBeInTheDocument();
    expect(screen.getByTitle('Not helpful')).toBeInTheDocument();
  });

  it('calls rateFile with up when upvote clicked', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => screen.getByText('lecture1.pdf'));

    fireEvent.click(screen.getByTitle('Helpful'));
    await waitFor(() => {
      expect(rateFile).toHaveBeenCalledWith('g1', 'meta1', 'u1', 'up');
    });
  });

  it('calls rateFile with down when downvote clicked', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => screen.getByText('lecture1.pdf'));

    fireEvent.click(screen.getByTitle('Not helpful'));
    await waitFor(() => {
      expect(rateFile).toHaveBeenCalledWith('g1', 'meta1', 'u1', 'down');
    });
  });

  it('does not show upvote/downvote when metaId is missing', async () => {
    getGroupFolderFiles.mockResolvedValue({
      success: true,
      files: [{ ...mockFile, metaId: undefined }],
    });
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => screen.getByText('lecture1.pdf'));

    expect(screen.queryByTitle('Helpful')).not.toBeInTheDocument();
    expect(screen.queryByTitle('Not helpful')).not.toBeInTheDocument();
  });

  it('shows upvote count when upvotes > 0', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => screen.getByTitle('Helpful'));
    expect(screen.getByTitle('Helpful').textContent).toContain('2');
  });

  it('shows file icon from getFileTypeIcon', async () => {
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => screen.getByText('lecture1.pdf'));
    expect(getFileTypeIcon).toHaveBeenCalledWith('lecture1.pdf');
  });

  it('shows delete error when user is not file owner', async () => {
    getGroupFolderFiles.mockResolvedValue({
      success: true,
      files: [{ ...mockFile, uploaderId: 'u2' }],
    });
    firebase.auth.currentUser = { uid: 'u1', displayName: 'Alice' };
    await renderAndLoad();
    fireEvent.click(screen.getByText(/📂 Lectures/));
    await waitFor(() => screen.getByText('lecture1.pdf'));
    expect(screen.queryByTitle('Delete file')).not.toBeInTheDocument();
  });
});
