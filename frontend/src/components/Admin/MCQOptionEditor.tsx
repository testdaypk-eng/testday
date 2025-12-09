import {
  FormControl,
  FormLabel,
  VStack,
  HStack,
  Input,
  Radio,
  RadioGroup,
  FormErrorMessage,
} from '@chakra-ui/react';
import { useFormContext, useFieldArray, Controller } from 'react-hook-form';
import { QuestionFormInputs } from './QuestionModal';

const MCQOptionEditor = () => {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<QuestionFormInputs>();

  // This hook manages the dynamic array of options
  const { fields } = useFieldArray({
    control,
    name: 'options',
  });

  return (
    <FormControl isInvalid={!!errors.options}>
      <FormLabel>MCQ Options</FormLabel>
      
      {/* We use <Controller> to integrate Chakra's RadioGroup with react-hook-form */}
      <Controller
        name="options"
        control={control}
        rules={{
          validate: (options) =>
            options.some((opt) => opt.is_correct) || 'One option must be correct',
        }}
        render={({ field: { onChange, value } }) => (
          <RadioGroup
            // When a radio is changed, we remap the whole options array
            onChange={(correctIndex) =>
              onChange(
                value.map((option, idx) => ({
                  ...option,
                  is_correct: idx === parseInt(correctIndex, 10),
                }))
              )
            }
            // Find the index of the currently correct option
            value={value.findIndex((opt) => opt.is_correct).toString()}
          >
            <VStack spacing={4} align="stretch">
              {fields.map((field, index) => (
                <HStack key={field.id}>
                  <Radio value={index.toString()} />
                  <Input
                    placeholder={`Option ${String.fromCharCode(65 + index)}`}
                    {...register(`options.${index}.text`, {
                      required: 'Option text cannot be empty',
                    })}
                    isInvalid={!!errors.options?.[index]?.text}
                  />
                </HStack>
              ))}
            </VStack>
          </RadioGroup>
        )}
      />
      <FormErrorMessage>
        {errors.options && errors.options.root?.message}
      </FormErrorMessage>
    </FormControl>
  );
};

export default MCQOptionEditor;