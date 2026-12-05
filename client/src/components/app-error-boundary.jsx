import { Component } from "react";

import { AppErrorScreen } from "@/components/app-status";

export default class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("VisionQuest crashed", error, info?.componentStack);
  }

  handleRetry = () => {
    this.setState({ error: null });
  };

  render() {
    if (this.state.error) {
      return (
        <AppErrorScreen
          title="Something went wrong"
          description="VisionQuest hit an unexpected error. Your saved quests are still safe. Try again to reload this screen."
          onRetry={this.handleRetry}
        />
      );
    }

    return this.props.children;
  }
}
