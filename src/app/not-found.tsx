import StatusPage from '@/components/StatusPage';

export default function NotFound() {
  return (
    <StatusPage
      lottieSrc="/animations/Error.lottie"
      title="Sidan hittades inte"
      description={
        <p>Oj! Sidan du letar efter verkar inte finnas. Den kan ha flyttats eller tagits bort.</p>
      }
    />
  );
}
