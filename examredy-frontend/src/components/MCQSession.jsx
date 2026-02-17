import { useState } from 'react';

const MCQSession = ({ questions, onSubmitAnswer, onCompleteSession, sessionId }) => {
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [selectedOption, setSelectedOption] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [score, setScore] = useState(0);
    const [answeredQuestions, setAnsweredQuestions] = useState([]);

    const currentQuestion = questions[currentQuestionIndex];
    const isLastQuestion = currentQuestionIndex === questions.length - 1;

    const handleOptionSelect = (option) => {
        if (feedback) return; // Already answered
        setSelectedOption(option);
    };

    const handleSubmit = async () => {
        if (!selectedOption) return;

        try {
            const response = await onSubmitAnswer({
                sessionId,
                mcqId: currentQuestion.id,
                selectedOption
            });

            setFeedback(response.data);
            if (response.data.correct) {
                setScore(score + 1);
            }

            setAnsweredQuestions([...answeredQuestions, {
                question: currentQuestion,
                selected: selectedOption,
                correct: response.data.correct
            }]);
        } catch (error) {
            console.error('Failed to submit answer:', error);
            alert('Failed to submit answer. Please try again.');
        }
    };

    const handleNext = () => {
        if (isLastQuestion) {
            handleComplete();
        } else {
            setCurrentQuestionIndex(currentQuestionIndex + 1);
            setSelectedOption(null);
            setFeedback(null);
        }
    };

    const handleComplete = async () => {
        try {
            const response = await onCompleteSession({ sessionId });
            // Show results in a modal or navigate to results page
            alert(`Session Complete!\n\nTotal Questions: ${response.data.totalQuestions}\nCorrect Answers: ${response.data.correctAnswers}\nAccuracy: ${response.data.accuracy}%\nScore: ${response.data.score}`);
            window.location.reload();
        } catch (error) {
            console.error('Failed to complete session:', error);
        }
    };

    const getOptionClass = (option) => {
        const baseClass = "w-full p-4 rounded-lg border-2 text-left font-medium transition-all duration-300 ";

        if (!feedback) {
            // Before answering
            if (selectedOption === option) {
                return baseClass + "border-primary-500 bg-primary-50 transform scale-105";
            }
            return baseClass + "border-gray-300 hover:border-primary-400 hover:bg-primary-50";
        }

        // After answering
        if (option === feedback.correctOption) {
            return baseClass + "border-green-500 bg-green-100 text-green-800";
        }
        if (selectedOption === option && !feedback.correct) {
            return baseClass + "border-red-500 bg-red-100 text-red-800";
        }
        return baseClass + "border-gray-200 bg-gray-50 opacity-60";
    };

    return (
        <div className="max-w-4xl mx-auto">
            {/* Progress Bar */}
            <div className="mb-8">
                <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-gray-700">
                        Question {currentQuestionIndex + 1} of {questions.length}
                    </span>
                    <span className="text-sm font-medium text-primary-600">
                        Score: {score}/{answeredQuestions.length}
                    </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                    <div
                        className="bg-gradient-to-r from-primary-500 to-accent-500 h-3 rounded-full transition-all duration-500"
                        style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
                    ></div>
                </div>
            </div>

            {/* Question Card */}
            <div className="card mb-6">
                <div className="flex items-start justify-between mb-4">
                    <h2 className="text-2xl font-bold text-gray-800">
                        {currentQuestion.question}
                    </h2>
                    {currentQuestion.difficulty && (
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${currentQuestion.difficulty === 'easy' ? 'bg-green-100 text-green-800' :
                                currentQuestion.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                    'bg-red-100 text-red-800'
                            }`}>
                            {currentQuestion.difficulty.toUpperCase()}
                        </span>
                    )}
                </div>

                {/* Options */}
                <div className="space-y-3">
                    {['A', 'B', 'C', 'D'].map((option) => (
                        <button
                            key={option}
                            onClick={() => handleOptionSelect(option)}
                            disabled={!!feedback}
                            className={getOptionClass(option)}
                        >
                            <span className="font-bold mr-3">{option}.</span>
                            {currentQuestion.options[option]}
                        </button>
                    ))}
                </div>

                {/* Feedback */}
                {feedback && (
                    <div className={`mt-6 p-4 rounded-lg ${feedback.correct ? 'bg-green-50 border-2 border-green-500' : 'bg-red-50 border-2 border-red-500'
                        }`}>
                        <div className="flex items-center mb-2">
                            {feedback.correct ? (
                                <>
                                    <svg className="w-6 h-6 text-green-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    <span className="font-bold text-green-800">Correct!</span>
                                </>
                            ) : (
                                <>
                                    <svg className="w-6 h-6 text-red-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                    <span className="font-bold text-red-800">Incorrect! Correct answer: {feedback.correctOption}</span>
                                </>
                            )}
                        </div>
                        <p className="text-gray-700 mt-2">
                            <span className="font-semibold">Explanation:</span> {feedback.explanation}
                        </p>
                    </div>
                )}

                {/* Action Buttons */}
                <div className="mt-6 flex justify-end space-x-4">
                    {!feedback ? (
                        <button
                            onClick={handleSubmit}
                            disabled={!selectedOption}
                            className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Submit Answer
                        </button>
                    ) : (
                        <button
                            onClick={handleNext}
                            className="btn-primary"
                        >
                            {isLastQuestion ? 'Complete Session' : 'Next Question →'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default MCQSession;
