export const ErrorState = ({
  message,
}: {
  message: string;
  onRetry: () => void;
}) => <p>{message}</p>;
