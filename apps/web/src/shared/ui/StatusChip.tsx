import './StatusChip.css';

type Tone = 'pending' | 'success' | 'danger' | 'warning' | 'neutral';

/** Maps a backend status string to a chip tone. */
function toneFor(status: string): Tone {
  switch (status) {
    case 'Approved':
    case 'Connected':
    case 'Sent':
    case 'Processed':
      return 'success';
    case 'Rejected':
    case 'Failed':
    case 'Error':
    case 'Unauthorized':
      return 'danger';
    case 'Pending Review':
    case 'Queued':
      return 'pending';
    case 'Changes Requested':
    case 'Clarification Required':
    case 'On Hold':
    case 'Disconnected':
    case 'Duplicate':
      return 'warning';
    default:
      return 'neutral';
  }
}

/** Consistent coloured status chip used across the Teams tables. */
export function StatusChip({ status }: { status: string }) {
  return (
    <span className={`status-chip status-chip--${toneFor(status)}`}>
      {status}
    </span>
  );
}
